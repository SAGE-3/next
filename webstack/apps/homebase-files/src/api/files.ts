/**
 * Copyright (c) SAGE3 Development Team 2022. All Rights Reserved
 * University of Hawaii, University of Illinois Chicago, Virginia Tech
 *
 * Distributed under the terms of the SAGE3 License.  The full license is in
 * the file LICENSE, distributed as part of this software.
 */

/**
 * Upload API Router.
 * @file Upload Router
 * @author <a href="mailto:renambot@uic.edu">Luc Renambot</a>
 * @version 1.0.0
 */

// Express web server framework
import express from 'express';
// Node modules
import * as path from 'path';
import { v5 as uuidv5 } from 'uuid';
import { Readable } from 'node:stream';

// Get server configuration
import { config } from '../config';
// Asset model
import { AssetsCollection } from './assetsCollection';
// SSRF-safe fetch of user-provided URLs
import { fetchPublicURL } from './fetch-public';
import { isPathInside } from '@sage3/backend';
import { createRateLimiter } from '@sage3/sagebase';

/**
 * App route/api express middleware.
 * @returns {express.Router} returns the express router object
 */
export function FilesRouter(): express.Router {
  const router = express.Router();

  // Download a file from a URL and pipe it to the response
  // route: /api/files/download/:url
  router.get('/download/:url', async ({ params }, res) => {
    const fileUrl = params.url as string;
    if (!fileUrl) return res.status(400).send('Missing URL');
    try {
      // Fetch the URL, refusing private/internal addresses
      const response = await fetchPublicURL(fileUrl);
      if (!response.ok) throw new Error(`Fetch failed: ${response.status}`);
      const body = response.body;
      if (!body) return res.status(500).send('No content returned');

      // Forward headers
      // set the content type to the one from the fetched file or default to binary
      res.setHeader('Content-Type', response.headers.get('content-type') || 'application/octet-stream');
      // set the content disposition to attachment to prompt download with the original filename
      // or 'download' if the filename cannot be determined from the URL
      const filename = decodeURIComponent(fileUrl.split('/').pop() || 'download').replace(/["\\\r\n]/g, '');
      res.setHeader('Content-Disposition', `attachment; filename="${filename || 'download'}"`);

      // Convert from Web stream -> Node stream
      const nodeStream = Readable.fromWeb(body as any);
      nodeStream.pipe(res);
    } catch (err) {
      console.error(err);
      res.status(500).send('Download failed');
    }
  });

  // Get one asset: GET /api/files/:id/:token
  // route: /api/files/:id/:token
  router.use('/:id/:token', createRateLimiter(60));
  router.get('/:id/:token', async ({ params }, res) => {
    // Get the asset
    const data = await AssetsCollection.get(params.id);
    // Calculate the uuid v5 from asset id and namespace (from config)
    const key = uuidv5(params.id, config.namespace);
    // if it matches the passed token, send the file
    if (data && key === params.token) {
      // Containment check: only serve files that live inside the assets folder.
      // Asset documents are stored data and their `path` is not a trusted value
      // on its own, so a crafted path (e.g. ../keys/jwt_private.pem, /app/sage3-prod.hjson,
      // /proc/self/environ) must not escape the assets directory (issue #1465).
      const filePath = path.resolve(data.data.path);
      if (!isPathInside(path.resolve(config.public), filePath)) {
        console.warn('Files> refused out-of-bounds asset download', params.id, data.data.path);
        res.status(403).send({ success: false });
        return;
      }
      res.status(200).download(filePath, data.data.originalfilename);
    } else {
      res.status(500).send({ success: false });
    }
  });

  return router;
}
