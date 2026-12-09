/**
 * Copyright (c) SAGE3 Development Team 2022. All Rights Reserved
 * University of Hawaii, University of Illinois Chicago, Virginia Tech
 *
 * Distributed under the terms of the SAGE3 License.  The full license is in
 * the file LICENSE, distributed as part of this software.
 */

import { useEffect, useMemo, useState, useRef } from 'react';
import { Box, Button, ButtonGroup, Input, Text, Tooltip, useColorModeValue, useToast } from '@chakra-ui/react';
import OpenSeadragon from 'openseadragon';
import { throttle } from 'throttle-debounce';
import {
  MdCameraAlt,
  MdFileDownload,
  MdMap,
  MdRotateLeft,
  MdRotateRight,
  MdStraighten,
  MdSync,
  MdZoomIn,
  MdZoomOut,
  MdZoomOutMap,
} from 'react-icons/md';

import { useAssetStore, useAppStore, useUser, apiUrls, downloadFile } from '@sage3/frontend';
import { Asset } from '@sage3/shared/types';

import { DeepZoomImageApp } from './index';
import { AppState } from '../../types';
import { AppWindow } from '../../components';

// Viewers of the apps shown on this page, by app id: lets the toolbars drive them
const viewers = new Map<string, OpenSeadragon.Viewer>();

// Send the view to the server at most every 100 ms while zooming and panning
const SYNC_RATE = 100;
// Zoom factor of the toolbar buttons
const ZOOM_STEP = 1.5;
// Widest scale bar, in screen pixels
const SCALEBAR_WIDTH = 150;

// The viewer of an app, once its image is loaded
function openViewer(id: string): OpenSeadragon.Viewer | undefined {
  const v = viewers.get(id);
  return v && v.isOpen() ? v : undefined;
}

// Picture of the current view, at the size it has on screen
async function captureView(v: OpenSeadragon.Viewer): Promise<Blob> {
  // Wait for the tiles of the view, 5 seconds at most
  const image = v.world.getItemAt(0);
  if (!image.getFullyLoaded()) {
    await new Promise<void>((resolve) => {
      image.addOnceHandler('fully-loaded-change', () => resolve());
      setTimeout(resolve, 5000);
    });
  }
  const canvas = v.drawer.canvas as HTMLCanvasElement;
  // toBlob fails if the tiles come from a server that does not allow reading them (CORS)
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Empty picture'))), 'image/png');
  });
}

// Zoom in or out around the center of the view
function zoomBy(v: OpenSeadragon.Viewer, factor: number) {
  v.viewport.zoomBy(factor);
  v.viewport.applyConstraints();
}

// Length for the scale bar: a round number (1, 2 or 5 x 10^n) that fits in SCALEBAR_WIDTH.
// imageZoom is screen pixels per image pixel, pixelSize is microns per image pixel (0: unknown)
function scaleBar(imageZoom: number, pixelSize: number): { width: number; label: string } {
  const unit = pixelSize > 0 ? pixelSize : 1;
  const max = (SCALEBAR_WIDTH / imageZoom) * unit;
  const pow = Math.pow(10, Math.floor(Math.log10(max)));
  const length = ([5, 2, 1].find((n) => n * pow <= max) || 1) * pow;
  const short = (n: number) => parseFloat(n.toPrecision(3)).toLocaleString();
  let label = short(length) + ' px';
  if (pixelSize > 0) {
    if (length < 1) label = short(length * 1000) + ' nm';
    else if (length < 1000) label = short(length) + ' µm';
    else if (length < 1000000) label = short(length / 1000) + ' mm';
    else label = short(length / 1000000) + ' m';
  }
  return { width: (length / unit) * imageZoom, label };
}

/* App component for DeepZoomImage */

function AppComponent(props: DeepZoomImageApp): JSX.Element {
  const updateState = useAppStore((state) => state.updateState);
  const update = useAppStore((state) => state.update);
  const assets = useAssetStore((state) => state.assets);
  const s = props.data.state;
  // file from the asset manager
  const [file, setFile] = useState<Asset>();
  // Keep handle to the viewer
  const viewer = useRef<OpenSeadragon.Viewer>();
  // Widths of the image and of the view in pixels, known once the image is loaded
  const [imageWidth, setImageWidth] = useState(0);
  const [viewWidth, setViewWidth] = useState(0);
  // me me me
  const { user } = useUser();

  // Chakra Color Mode for grid color
  const bgColor = useColorModeValue('white', 'black');

  useEffect(() => {
    const myasset = assets.find((a) => a._id === s.assetid);
    if (myasset) {
      setFile(myasset);
      // Update the app title
      update(props._id, { title: myasset?.data.originalfilename });
    }
  }, [s.assetid, assets]);

  // Send my view to the other users: one throttled update for zoom and pan
  const sendView = useMemo(() => {
    let sent = '';
    return throttle(SYNC_RATE, () => {
      const v = viewer.current;
      if (!v || !v.isOpen()) return;
      const center = v.viewport.getCenter();
      const view = { zoomLevel: v.viewport.getZoom(), zoomCenter: [center.x, center.y] };
      // a resize raises events without moving the view
      if (JSON.stringify(view) === sent) return;
      sent = JSON.stringify(view);
      updateState(props._id, view);
    });
  }, [props._id]);

  // Update from backend
  useEffect(() => {
    const v = viewer.current;
    // if it's my update, the view is already there
    if (!v || !v.isOpen() || props._updatedBy === user?._id) return;
    // disable handlers
    v.removeHandler('zoom', sendView);
    v.removeHandler('pan', sendView);
    v.viewport.zoomTo(s.zoomLevel);
    v.viewport.panTo(new OpenSeadragon.Point(s.zoomCenter[0], s.zoomCenter[1]));
    // put interaction handlers back
    v.addHandler('zoom', sendView);
    v.addHandler('pan', sendView);
  }, [s.zoomLevel, s.zoomCenter[0], s.zoomCenter[1]]);

  // Rotation and overview window, for everybody
  useEffect(() => {
    const v = viewer.current;
    if (!v || !v.isOpen()) return;
    v.viewport.setRotation(s.rotation || 0);
    if (v.navigator) v.navigator.element.style.display = s.showNavigator === false ? 'none' : '';
  }, [s.rotation, s.showNavigator, imageWidth]);

  useEffect(() => {
    if (file && !viewer.current) {
      // create the image viewer with the right data and path
      viewer.current = OpenSeadragon({
        // suppporting div
        id: 'zoom_' + props._id,
        // icons for the library
        prefixUrl: '/images/',
        // show the little overview window (auto-hides)
        showNavigator: true,
        // remove the navigation button bar
        showNavigationControl: false,
        // minimum dimension of the viewport, here allows half size
        minZoomImageRatio: 0.5,
        // maximum ratio to allow a zoom-in
        maxZoomPixelRatio: 10,
        // animation in sec.
        animationTime: 1.0,
        // At least half in the window
        visibilityRatio: 0.5,
        // change tileSources for your dataset
        tileSources: apiUrls.assets.getAssetById(file.data.file),
        // setup for CORS
        crossOriginPolicy: 'Anonymous',
        // Draw with a 2D canvas, as before OpenSeadragon 5. The new default (WebGL) uses
        // two contexts per app (view + navigator) and browsers only allow about 16 per page.
        drawer: 'canvas',
      });
      viewers.set(props._id, viewer.current);

      // Handler when dataset is loaded
      viewer.current.addHandler('open', (e: OpenSeadragon.OpenEvent) => {
        // @ts-expect-error source missing dimensions
        const imginfo = { w: viewer.current.source.width, h: viewer.current.source.height };
        const info = imginfo.w.toLocaleString() + ' x ' + imginfo.h.toLocaleString() + ' pixels';
        // Update the app title
        update(props._id, { title: file.data.originalfilename + ' ' + info });
        // Reset the view
        e.eventSource.viewport.zoomTo(s.zoomLevel);
        e.eventSource.viewport.panTo(new OpenSeadragon.Point(s.zoomCenter[0], s.zoomCenter[1]));
        // Sizes for the scale bar
        setImageWidth(imginfo.w);
        setViewWidth(e.eventSource.viewport.getContainerSize().x);
        // Interaction handlers
        e.eventSource.addHandler('zoom', sendView);
        e.eventSource.addHandler('pan', sendView);
      });
      viewer.current.addHandler('resize', (e: OpenSeadragon.ResizeEvent) => setViewWidth(e.newContainerSize.x));
    }
  }, [file]);

  // Free the viewer when the app is closed
  useEffect(() => {
    return () => {
      sendView.cancel();
      viewers.delete(props._id);
      viewer.current?.destroy();
      viewer.current = undefined;
    };
  }, []);

  // Screen pixels per image pixel (a zoom level of 1 fits the image width in the view)
  const imageZoom = imageWidth ? (s.zoomLevel * viewWidth) / imageWidth : 0;
  const bar = s.showScalebar && imageZoom > 0 ? scaleBar(imageZoom, s.pixelSize || 0) : null;

  return (
    <AppWindow app={props}>
      <Box position="relative" width="100%" height="100%">
        <Box id={'zoom_' + props._id} roundedBottom="md" bg={bgColor} width="100%" height="100%" p={2}></Box>
        {bar && (
          <Box position="absolute" left={4} bottom={4} px={2} pb={1} bg="blackAlpha.700" color="white" rounded="sm" pointerEvents="none">
            <Text fontSize="sm" textAlign="center" whiteSpace="nowrap">
              {bar.label}
            </Text>
            <Box width={bar.width + 'px'} height="6px" border="2px solid white" borderTop="none"></Box>
          </Box>
        )}
      </Box>
    </AppWindow>
  );
}

/* App toolbar component for the app DeepZoomImage */
function ToolbarComponent(props: DeepZoomImageApp): JSX.Element {
  const s = props.data.state;
  const updateState = useAppStore((state) => state.updateState);
  const createApp = useAppStore((state) => state.create);
  const assets = useAssetStore((state) => state.assets);
  const file = assets.find((a) => a._id === s.assetid);
  const viewer = openViewer(props._id);
  const toast = useToast();
  // A snapshot is being made
  const [capturing, setCapturing] = useState(false);
  // Size of an image pixel, as typed
  const [pixelSize, setPixelSize] = useState(s.pixelSize ? String(s.pixelSize) : '');
  useEffect(() => {
    if (Number(pixelSize) !== (s.pixelSize || 0)) setPixelSize(s.pixelSize ? String(s.pixelSize) : '');
  }, [s.pixelSize]);

  // Current zoom: 100% is one image pixel per screen pixel
  const percent = viewer ? Math.round(viewer.viewport.viewportToImageZoom(s.zoomLevel) * 100) : 0;
  const showNavigator = s.showNavigator !== false;

  const rotate = (angle: number) => updateState(props._id, { rotation: ((s.rotation || 0) + angle + 360) % 360 });
  const changePixelSize = (value: string) => {
    setPixelSize(value);
    const size = Number(value);
    if (!isNaN(size) && size >= 0) updateState(props._id, { pixelSize: size });
  };

  // Save the current view as an image asset and open it to the right of the app
  const snapshot = async () => {
    if (!viewer) return;
    setCapturing(true);
    try {
      const blob = await captureView(viewer);
      const name = (file?.data.originalfilename || 'zoom').replace(/\.dzi$/i, '') + '-snapshot.png';
      const fd = new FormData();
      fd.append('files', new File([blob], name, { type: 'image/png' }));
      fd.append('room', props.data.roomId);
      const headers = { 'x-sage3-room': props.data.roomId };
      const res = await fetch(apiUrls.assets.upload, { method: 'POST', headers, body: fd, credentials: 'include' });
      if (!res.ok) throw new Error('Upload failed');
      const ids = (await res.json()) as string[];
      if (!ids[0]) throw new Error('Upload failed');
      // Same width as the app, with the proportions of the view
      const canvas = viewer.drawer.canvas as HTMLCanvasElement;
      const width = props.data.size.width;
      await createApp({
        title: name,
        roomId: props.data.roomId,
        boardId: props.data.boardId,
        position: { x: props.data.position.x + width + 20, y: props.data.position.y, z: 0 },
        size: { width, height: Math.round((width * canvas.height) / canvas.width), depth: 0 },
        rotation: { x: 0, y: 0, z: 0 },
        type: 'ImageViewer',
        state: { assetid: ids[0] },
        raised: true,
        dragging: false,
        pinned: false,
      });
    } catch (err) {
      toast({ title: 'Snapshot failed', description: err instanceof Error ? err.message : '', status: 'error', duration: 4000 });
    }
    setCapturing(false);
  };

  return (
    <>
      <ButtonGroup isAttached size="xs" colorScheme="teal" isDisabled={!viewer}>
        <Tooltip placement="top" hasArrow={true} label={'Zoom Out'} openDelay={400}>
          <Button onClick={() => viewer && zoomBy(viewer, 1 / ZOOM_STEP)}>
            <MdZoomOut size="16px" />
          </Button>
        </Tooltip>
        <Tooltip placement="top" hasArrow={true} label={'Zoom to 100% (actual pixels)'} openDelay={400}>
          <Button onClick={() => viewer && viewer.viewport.zoomTo(viewer.viewport.imageToViewportZoom(1))} minW="52px">
            {percent ? percent.toLocaleString() + '%' : '-'}
          </Button>
        </Tooltip>
        <Tooltip placement="top" hasArrow={true} label={'Zoom In'} openDelay={400}>
          <Button onClick={() => viewer && zoomBy(viewer, ZOOM_STEP)}>
            <MdZoomIn size="16px" />
          </Button>
        </Tooltip>
        <Tooltip placement="top" hasArrow={true} label={'Show Whole Image'} openDelay={400}>
          <Button onClick={() => viewer && viewer.viewport.goHome()}>
            <MdZoomOutMap size="16px" />
          </Button>
        </Tooltip>
      </ButtonGroup>

      <ButtonGroup isAttached size="xs" colorScheme="teal" ml={1} isDisabled={!viewer}>
        <Tooltip placement="top" hasArrow={true} label={'Rotate Left'} openDelay={400}>
          <Button onClick={() => rotate(-90)}>
            <MdRotateLeft size="16px" />
          </Button>
        </Tooltip>
        <Tooltip placement="top" hasArrow={true} label={'Rotate Right'} openDelay={400}>
          <Button onClick={() => rotate(90)}>
            <MdRotateRight size="16px" />
          </Button>
        </Tooltip>
      </ButtonGroup>

      <ButtonGroup isAttached size="xs" colorScheme="teal" ml={1}>
        <Tooltip placement="top" hasArrow={true} label={showNavigator ? 'Hide Overview' : 'Show Overview'} openDelay={400}>
          <Button variant={showNavigator ? 'solid' : 'outline'} onClick={() => updateState(props._id, { showNavigator: !showNavigator })}>
            <MdMap size="16px" />
          </Button>
        </Tooltip>
        <Tooltip placement="top" hasArrow={true} label={s.showScalebar ? 'Hide Scale Bar' : 'Show Scale Bar'} openDelay={400}>
          <Button variant={s.showScalebar ? 'solid' : 'outline'} onClick={() => updateState(props._id, { showScalebar: !s.showScalebar })}>
            <MdStraighten size="16px" />
          </Button>
        </Tooltip>
      </ButtonGroup>
      {s.showScalebar && (
        <Tooltip placement="top" hasArrow={true} label={'Size of an image pixel in microns (empty: scale bar in pixels)'} openDelay={400}>
          <Input
            size="xs"
            width="70px"
            ml={1}
            type="number"
            min={0}
            step="any"
            placeholder="µm/pixel"
            value={pixelSize}
            onChange={(e) => changePixelSize(e.target.value)}
          />
        </Tooltip>
      )}

      <ButtonGroup isAttached size="xs" colorScheme="teal" ml={1}>
        <Tooltip placement="top" hasArrow={true} label={'Snapshot of the View as an Image'} openDelay={400}>
          <Button isDisabled={!viewer} isLoading={capturing} onClick={snapshot}>
            <MdCameraAlt size="16px" />
          </Button>
        </Tooltip>
        <Tooltip placement="top" hasArrow={true} label={'Download the DZI File'} openDelay={400}>
          <Button
            isDisabled={!file}
            onClick={() => file && downloadFile(apiUrls.assets.getAssetById(file.data.file), file.data.originalfilename)}
          >
            <MdFileDownload size="16px" />
          </Button>
        </Tooltip>
      </ButtonGroup>
    </>
  );
}

/**
 * Grouped App toolbar component, this component will display when a group of apps are selected
 * @returns JSX.Element | null
 */
const GroupedToolbarComponent = (props: { apps: DeepZoomImageApp[] }) => {
  const updateStateBatch = useAppStore((state) => state.updateStateBatch);

  // Apply an action to the viewer of each selected app
  const forEachViewer = (action: (v: OpenSeadragon.Viewer) => void) => {
    props.apps.forEach((app) => {
      const v = openViewer(app._id);
      if (v) action(v);
    });
  };

  // Give all the apps the view of the first one: zoom, position and rotation
  const matchViews = () => {
    const first = props.apps[0].data.state;
    forEachViewer((v) => {
      v.viewport.zoomTo(first.zoomLevel);
      v.viewport.panTo(new OpenSeadragon.Point(first.zoomCenter[0], first.zoomCenter[1]));
    });
    const ps: Array<{ id: string; updates: Partial<AppState> }> = [];
    props.apps.forEach((app) => ps.push({ id: app._id, updates: { rotation: first.rotation || 0 } }));
    updateStateBatch(ps);
  };

  return (
    <ButtonGroup isAttached size="xs" colorScheme="teal">
      <Tooltip placement="top" hasArrow={true} label={'Zoom Out'} openDelay={400}>
        <Button onClick={() => forEachViewer((v) => zoomBy(v, 1 / ZOOM_STEP))}>
          <MdZoomOut size="16px" />
        </Button>
      </Tooltip>
      <Tooltip placement="top" hasArrow={true} label={'Zoom In'} openDelay={400}>
        <Button onClick={() => forEachViewer((v) => zoomBy(v, ZOOM_STEP))}>
          <MdZoomIn size="16px" />
        </Button>
      </Tooltip>
      <Tooltip placement="top" hasArrow={true} label={'Show Whole Images'} openDelay={400}>
        <Button onClick={() => forEachViewer((v) => v.viewport.goHome())}>
          <MdZoomOutMap size="16px" />
        </Button>
      </Tooltip>
      <Tooltip placement="top" hasArrow={true} label={'Match the View of the First Image'} openDelay={400}>
        <Button onClick={matchViews}>
          <MdSync size="16px" />
        </Button>
      </Tooltip>
    </ButtonGroup>
  );
};

export default { AppComponent, ToolbarComponent, GroupedToolbarComponent };
