/**
 * Copyright (c) SAGE3 Development Team 2026. All Rights Reserved
 * University of Hawaii, University of Illinois Chicago, Virginia Tech
 *
 * Distributed under the terms of the SAGE3 License.  The full license is in
 * the file LICENSE, distributed as part of this software.
 */

import { SBAuthSchema } from '@sage3/sagebase';

import { CollectionWrite } from './SAGECollection';

/**
 * Rules for the generic REST and WebSocket writes on assets.
 *
 * Asset documents are created and their files are written on the server during
 * upload (POST /api/assets/upload); the server owns every field, including the
 * on-disk `path`, `destination` and `file` that later drive filesystem reads
 * (the download-by-id route) and cleanup. No client flow creates or edits an
 * asset through the generic routes — the webapp only reads and deletes them —
 * so a generic create or update coming over REST/WebSocket is not legitimate.
 *
 * Allowing a generic update let any authenticated user rewrite `path` to an
 * arbitrary location and then download that file (issue #1465). We refuse
 * create and update here; delete stays allowed (gated by the role check) so a
 * user can still remove their own assets. Server-side transfers and deletions
 * call the collection directly and do not pass through this check.
 *
 * @returns an error message to refuse the write, or undefined to allow it
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function checkAssetWrite(write: CollectionWrite, _auth: SBAuthSchema): string | undefined {
  if (write.action === 'create') return 'Assets are created via /api/assets/upload';
  if (write.action === 'update') return 'Assets cannot be modified through this route';
  // delete: allowed; the role check already decides who may delete assets
  return undefined;
}
