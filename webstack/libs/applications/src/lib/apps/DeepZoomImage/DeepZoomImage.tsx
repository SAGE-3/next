/**
 * Copyright (c) SAGE3 Development Team 2022. All Rights Reserved
 * University of Hawaii, University of Illinois Chicago, Virginia Tech
 *
 * Distributed under the terms of the SAGE3 License.  The full license is in
 * the file LICENSE, distributed as part of this software.
 */

import { useEffect, useMemo, useState, useRef } from 'react';
import { Box, Button, ButtonGroup, Tooltip, useColorModeValue, useToast } from '@chakra-ui/react';
import OpenSeadragon from 'openseadragon';
import { throttle } from 'throttle-debounce';
import { format } from 'date-fns/format';
import {
  MdCameraAlt,
  MdFileDownload,
  MdFlip,
  MdMap,
  MdRotateLeft,
  MdRotateRight,
  MdSync,
  MdZoomIn,
  MdZoomOut,
  MdZoomOutMap,
} from 'react-icons/md';

import { useAssetStore, useAppStore, useUIStore, useUser, apiUrls, downloadFile } from '@sage3/frontend';
import { Asset } from '@sage3/shared/types';

import { DeepZoomImageApp } from './index';
import { AppState } from '../../types';
import { AppWindow } from '../../components';

// Viewers of the apps shown on this page, by app id: lets the toolbars drive them
const viewers = new Map<string, OpenSeadragon.Viewer>();

// Send the view to the server at most every 100 ms while zooming and panning
const SYNC_RATE = 100;
// Zoom factors of a click and of a wheel step (the defaults of OpenSeadragon)
const CLICK_ZOOM = 2;
const WHEEL_ZOOM = 1.2;
// Zoom factor of the toolbar buttons
const ZOOM_STEP = 1.5;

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

// Show the whole image, upright and not flipped. The rotation is reset first: the fit depends on it.
// The caller also resets the shared rotation and flip
function showWhole(v: OpenSeadragon.Viewer) {
  v.viewport.setRotation(0);
  v.viewport.setFlip(false);
  v.viewport.goHome();
}

// Zoom in or out around the center of the view
function zoomBy(v: OpenSeadragon.Viewer, factor: number) {
  v.viewport.zoomBy(factor);
  v.viewport.applyConstraints();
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
  // The image is loaded
  const [ready, setReady] = useState(false);
  // me me me
  const { user } = useUser();

  // Selecting several apps by dragging on the board
  const lassoMode = useUIStore((state) => state.lassoMode);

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
    v.viewport.setFlip(!!s.flipped);
    // setVisible also redraws the overview, which is stale after being hidden.
    // Only call it on a change: hiding twice would make it remember 'hidden' as the shown style
    const show = s.showNavigator !== false;
    if (v.navigator && show !== (v.navigator.element.style.display !== 'none')) v.navigator.setVisible(show);
  }, [s.rotation, s.flipped, s.showNavigator, ready]);

  useEffect(() => {
    if (file && !viewer.current) {
      // create the image viewer with the right data and path
      viewer.current = OpenSeadragon({
        // suppporting div
        id: 'zoom_' + props._id,
        // icons for the library
        prefixUrl: '/images/',
        // show the little overview window
        showNavigator: true,
        // keep it visible: it used to fade out when the pointer left the image,
        // so showing it from the toolbar looked like nothing happened
        navigatorAutoFade: false,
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

      // The board is zoomed with a CSS scale, which OpenSeadragon does not know about: it gets
      // mouse positions in screen pixels and reads them as its own unscaled pixels, so a click
      // zooms on the wrong point and a drag does not follow the pointer. Redo the mouse
      // actions here with the positions corrected by the board scale.
      const v = viewer.current;
      const pointAt = (position: OpenSeadragon.Point) => v.viewport.pointFromPixel(position.times(1 / useUIStore.getState().scale), true);
      v.addHandler('canvas-click', (e: OpenSeadragon.CanvasClickEvent) => {
        e.preventDefaultAction = true;
        if (!e.quick) return;
        v.viewport.zoomBy(e.shift ? 1 / CLICK_ZOOM : CLICK_ZOOM, pointAt(e.position));
        v.viewport.applyConstraints();
      });
      v.addHandler('canvas-scroll', (e: OpenSeadragon.CanvasScrollEvent) => {
        e.preventDefaultAction = true;
        v.viewport.zoomBy(Math.pow(WHEEL_ZOOM, e.scroll), pointAt(e.position));
        v.viewport.applyConstraints();
      });
      // Keys: 0 for the whole image, 1 for 100%, and r (rotate) and f (flip) go to the shared state
      // instead of changing only my view
      v.addHandler('canvas-key', (e: OpenSeadragon.CanvasKeyEvent) => {
        const key = e.originalEvent as KeyboardEvent;
        if (key.ctrlKey || key.altKey || key.metaKey) return;
        if (key.code === 'Digit0') {
          e.preventDefaultAction = true;
          showWhole(v);
          updateState(props._id, { rotation: 0, flipped: false });
        } else if (key.code === 'Digit1') {
          v.viewport.zoomTo(v.viewport.imageToViewportZoom(1));
        } else if (key.code === 'KeyR') {
          e.preventDefaultAction = true;
          const angle = key.shiftKey ? -90 : 90;
          updateState(props._id, { rotation: (Math.round(v.viewport.getRotation()) + angle + 360) % 360 });
        } else if (key.code === 'KeyF') {
          e.preventDefaultAction = true;
          updateState(props._id, { flipped: !v.viewport.getFlip() });
        }
      });
      v.addHandler('canvas-drag', (e: OpenSeadragon.CanvasDragEvent) => {
        e.preventDefaultAction = true;
        v.viewport.panBy(v.viewport.deltaPointsFromPixels(e.delta.times(-1 / useUIStore.getState().scale)));
        v.viewport.applyConstraints();
      });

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
        setReady(true);
        // Interaction handlers
        e.eventSource.addHandler('zoom', sendView);
        e.eventSource.addHandler('pan', sendView);
      });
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

  return (
    <AppWindow app={props}>
      {/* OpenSeadragon turns pointer events back on for its own elements, so the app window cannot
          switch them off during a board selection: the viewer took the drag. Force them off here. */}
      <Box
        id={'zoom_' + props._id}
        roundedBottom="md"
        bg={bgColor}
        width="100%"
        height="100%"
        p={2}
        sx={lassoMode ? { '&, & *': { pointerEvents: 'none !important' } } : undefined}
      ></Box>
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

  // Current zoom: 100% is one image pixel per screen pixel
  const percent = viewer ? Math.round(viewer.viewport.viewportToImageZoom(s.zoomLevel) * 100) : 0;
  const showNavigator = s.showNavigator !== false;

  const resetView = () => {
    if (!viewer) return;
    showWhole(viewer);
    updateState(props._id, { rotation: 0, flipped: false });
  };
  const rotate = (angle: number) => updateState(props._id, { rotation: ((s.rotation || 0) + angle + 360) % 360 });

  // Save the current view as an image asset and open it to the right of the app
  const snapshot = async () => {
    if (!viewer) return;
    setCapturing(true);
    try {
      const blob = await captureView(viewer);
      // A name per snapshot: image name, date and time
      const dt = format(new Date(), 'yyyy-MM-dd-HH:mm:ss');
      const name = (file?.data.originalfilename || 'zoom').replace(/\.dzi$/i, '') + '-' + dt + '.png';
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
        <Tooltip placement="top" hasArrow={true} label={'Zoom to 100%, actual pixels (1)'} openDelay={400}>
          <Button onClick={() => viewer && viewer.viewport.zoomTo(viewer.viewport.imageToViewportZoom(1))} minW="52px">
            {percent ? percent.toLocaleString() + '%' : '-'}
          </Button>
        </Tooltip>
        <Tooltip placement="top" hasArrow={true} label={'Zoom In'} openDelay={400}>
          <Button onClick={() => viewer && zoomBy(viewer, ZOOM_STEP)}>
            <MdZoomIn size="16px" />
          </Button>
        </Tooltip>
        <Tooltip placement="top" hasArrow={true} label={'Show Whole Image, Reset Rotation and Flip (0)'} openDelay={400}>
          <Button onClick={resetView}>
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
        <Tooltip placement="top" hasArrow={true} label={'Rotate Right (r)'} openDelay={400}>
          <Button onClick={() => rotate(90)}>
            <MdRotateRight size="16px" />
          </Button>
        </Tooltip>
        <Tooltip placement="top" hasArrow={true} label={'Flip (f)'} openDelay={400}>
          <Button onClick={() => updateState(props._id, { flipped: !s.flipped })}>
            <MdFlip size="16px" />
          </Button>
        </Tooltip>
      </ButtonGroup>

      <ButtonGroup isAttached size="xs" colorScheme="teal" ml={1}>
        <Tooltip placement="top" hasArrow={true} label={showNavigator ? 'Hide Overview' : 'Show Overview'} openDelay={400}>
          <Button variant={showNavigator ? 'solid' : 'outline'} onClick={() => updateState(props._id, { showNavigator: !showNavigator })}>
            <MdMap size="16px" />
          </Button>
        </Tooltip>
      </ButtonGroup>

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

  // Show the whole image in all the apps, upright and not flipped
  const resetViews = () => {
    forEachViewer(showWhole);
    updateStateBatch(props.apps.map((app) => ({ id: app._id, updates: { rotation: 0, flipped: false } })));
  };

  // Give all the apps the view of the first one: zoom, position, rotation and flip
  const matchViews = () => {
    const first = props.apps[0].data.state;
    forEachViewer((v) => {
      v.viewport.zoomTo(first.zoomLevel);
      v.viewport.panTo(new OpenSeadragon.Point(first.zoomCenter[0], first.zoomCenter[1]));
    });
    const ps: Array<{ id: string; updates: Partial<AppState> }> = [];
    props.apps.forEach((app) => ps.push({ id: app._id, updates: { rotation: first.rotation || 0, flipped: !!first.flipped } }));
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
      <Tooltip placement="top" hasArrow={true} label={'Show Whole Images, Reset Rotation and Flip'} openDelay={400}>
        <Button onClick={resetViews}>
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
