/**
 * Copyright (c) SAGE3 Development Team 2022. All Rights Reserved
 * University of Hawaii, University of Illinois Chicago, Virginia Tech
 *
 * Distributed under the terms of the SAGE3 License.  The full license is in
 * the file LICENSE, distributed as part of this software.
 */

import { z } from 'zod';
import type { App } from '../../schema';

export const name = 'DeepZoomImage';

/**
 * SAGE3 application: DeepZoomImage
 * created by: Luc Renambot
 */

export const schema = z.object({
  assetid: z.string(),
  zoomLevel: z.number(),
  zoomCenter: z.array(z.number(), z.number()),
  // rotation of the image, in degrees
  rotation: z.number(),
  // show the overview window
  showNavigator: z.boolean(),
  // show the scale bar
  showScalebar: z.boolean(),
  // size of an image pixel in microns, 0 when unknown (scale bar in pixels)
  pixelSize: z.number(),
});
export type state = z.infer<typeof schema>;

export const init: Partial<state> = {
  assetid: '',
  zoomLevel: 1,
  zoomCenter: [0.5, 0.5],
  rotation: 0,
  showNavigator: true,
  showScalebar: false,
  pixelSize: 0,
};

export type DeepZoomImageApp = App<typeof name>;
