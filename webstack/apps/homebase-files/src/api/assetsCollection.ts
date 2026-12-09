/**
 * Copyright (c) SAGE3 Development Team 2026. All Rights Reserved
 * University of Hawaii, University of Illinois Chicago, Virginia Tech
 *
 * Distributed under the terms of the SAGE3 License.  The full license is in
 * the file LICENSE, distributed as part of this software.
 */

/**
 * The asset database model.
 *
 * @author <a href="mailto:renambot@uic.edu">Luc Renambot</a>
 * @version 1.0.0
 */

// Node modules
import * as fs from 'fs';
import * as path from 'path';

// Express web server framework
import express from 'express';

// SAGE3 modules
import { AssetSchema, ExtraVideoType, ExtraImageType } from '@sage3/shared/types';
import { CollectionWrite, getStaticAssetUrl, SAGE3Collection, checkAssetWrite, sageRouter } from '@sage3/backend';
import { isPDF, isImage, isGIF, isVideo } from '@sage3/shared';
import { SBAuthSchema } from '@sage3/sagebase';

// Queue for tasks
import { PDFProcessor, ImageProcessor, MetadataProcessor } from '../processors';
import { UploadConnector } from '../connectors/upload-connector';
import { uploadHandler } from './uploadHandler';
import { config } from '../config';

class SAGE3AssetsCollection extends SAGE3Collection<AssetSchema> {
  private metaQ!: MetadataProcessor;
  private imgQ!: ImageProcessor;
  private pdfQ!: PDFProcessor;

  constructor() {
    super('ASSETS', { file: '', room: '', owner: '' });
    const router = sageRouter<AssetSchema>(this);
    this.httpRouter = router;
  }

  // Rules for the generic REST and WebSocket writes (see checkAssetWrite).
  // The server owns asset fields (path/destination/file/owner/...); clients
  // may only read and delete, never create or modify through the generic routes.
  public override checkWrite(write: CollectionWrite, auth: SBAuthSchema): string | undefined {
    return checkAssetWrite(write, auth);
  }

  public async initialize(clear?: boolean, ttl?: number): Promise<void> {
    // Create an upload instance
    UploadConnector.getInstance();
    // call the base class method
    await super.initialize(clear, ttl);
    // This service owns the asset files on disk, but asset records are created
    // and deleted by the main server. Subscribe to the shared ASSETS collection
    // so that when a record is deleted (from any service), we remove its files
    // (original upload + derived PDF pages / image sizes / extracted text / metadata).
    await this.subscribeAll((message) => {
      if (message.type === 'DELETE') {
        this.deleteAssetFiles(message.doc.map((doc) => doc.data));
      }
    });
    // Upload files: POST /api/assets/upload
    this.router().post('/upload', uploadHandler);
    // Access to uploaded files: GET /api/assets/static/:filename
    const assetFolder = config.public;
    this.router().use('/static', express.static(assetFolder, { maxAge: '30d' }));
    // Finish the initialization by adding file processors
    this.setup();
    // Check the consistency of the collection
    await this.check();
  }

  /**
   * Initializing the collection.
   */
  public setup() {
    // Get some values from the configuration object
    const assetFolder = config.public;
    const redisUrl = config.redis.url;

    // A queue for metadata processing
    this.metaQ = new MetadataProcessor(redisUrl, assetFolder);
    console.log('Queue> metadata initialized', this.metaQ.getName());
    // A queue for image processing
    this.imgQ = new ImageProcessor(redisUrl, assetFolder);
    console.log('Queue> image initialized', this.imgQ.getName());
    // A queue for PDF processing
    this.pdfQ = new PDFProcessor(redisUrl, assetFolder);
    console.log('Queue> pdf initialized', this.pdfQ.getName());
  }

  /**
   * Checking up the asset DB at startup.
   */
  public async check() {
    const all = await AssetsCollection.getAll();
    console.log('Assets> count', all?.length);
    if (all) {
      for (const asset of all) {
        const exists = fs.existsSync(asset.data.path);
        if (!exists) {
          console.log('Assets> not present', asset._id, asset.data.originalfilename);
          // await AssetsCollection.delete(asset._id);
        }
      }
    }
  }

  /**
   * Process a file for metadata
   */
  public async metadataFile(id: string, file: string, fileType: string) {
    // extract metadata
    const t1 = await this.metaQ.addFile(id, file);

    const exif = t1.data;
    // Find a creation date from all the exif dates
    let realDate = new Date();
    if (!isNaN(Date.parse(exif.CreateDate))) {
      realDate = new Date(exif.CreateDate);
    } else if (!isNaN(Date.parse(exif.DateTimeOriginal))) {
      realDate = new Date(exif.DateTimeOriginal);
    } else if (!isNaN(Date.parse(exif.ModifyDate))) {
      realDate = new Date(exif.ModifyDate);
    } else if (!isNaN(Date.parse(exif.FileModifyDate))) {
      realDate = new Date(exif.FileModifyDate);
    }
    if (isGIF(fileType)) {
      const imgWidth = exif['ImageWidth'] || 400;
      const imgHeight = exif['ImageHeight'] || 400;
      const imageData: ExtraImageType = {
        filename: path.join(config.public, file),
        url: getStaticAssetUrl(file),
        fullSize: getStaticAssetUrl(file),
        width: imgWidth,
        height: imgHeight,
        aspectRatio: imgWidth / imgHeight,
        sizes: [],
      };
      return {
        dateCreated: realDate.toISOString(),
        derived: imageData,
        metadata: t1.result,
      };
    } else if (isImage(fileType) || isPDF(fileType)) {
      // image or pdf processed
      return {
        dateCreated: realDate.toISOString(),
        metadata: t1.result,
      };
    } else if (isVideo(fileType)) {
      // get the dimensions of the video from the medata
      let imgWidth = exif['ImageWidth'] || 1280;
      let imgHeight = exif['ImageHeight'] || 720;
      const rotation = exif['Rotation'] || 0;
      if (rotation === 90 || rotation === 270) {
        // swap width and height
        const tmp = imgWidth;
        imgWidth = imgHeight;
        imgHeight = tmp;
      }
      const derived: ExtraVideoType = {
        filename: file,
        url: '/' + getStaticAssetUrl(file),
        // video size
        width: imgWidth,
        height: imgHeight,
        // save the image aspect ratio
        aspectRatio: imgWidth / imgHeight,
        // video metadata
        duration: exif['TrackDuration'] || exif['MediaDuration'] || exif['Duration'] || '',
        birate: exif['AvgBitrate'] || '',
        framerate: exif['VideoFrameRate'] || 0,
        compressor: exif['CompressorName'] || exif['CompressorID'] || '',
        audioFormat: exif['AudioFormat'] || '',
        rotation: rotation,
      };
      // Fix video duration if it's object with Scale and Value properties
      if (!derived.duration && typeof exif['Duration'] !== 'string') {
        if (exif['Duration'].Scale && exif['Duration'].Value) {
          const value = exif['Duration'].Value * exif['Duration'].Scale;
          derived.duration = value.toFixed(2);
        }
      }
      return {
        dateCreated: realDate.toISOString(),
        metadata: t1.result,
        derived: derived,
      };
    } else {
      // everything else
      return {
        dateCreated: realDate.toISOString(),
        metadata: t1.result,
      };
    }
  }

  /**
   * Process a file for conversion: pdf/image processing
   */
  public async processFile(
    id: string,
    file: string,
    fileType: string,
    userId?: string,
    originalFilename?: string,
    uploadId?: string,
    fileId?: string,
    roomId?: string,
  ) {
    let t2;
    // convert image to multiple sizes
    if (isImage(fileType) && !isGIF(fileType)) {
      t2 = await this.imgQ.addFile(id, file);
    } else if (isPDF(fileType)) {
      // convert PDF to images
      t2 = await this.pdfQ.addFile(id, file, userId, originalFilename, uploadId, fileId, roomId).catch((err) => {
        return Promise.reject(err);
      });
    }
    if ((isImage(fileType) && !isGIF(fileType)) || isPDF(fileType)) {
      // image or pdf processed
      return t2.result;
    } else {
      return null;
    }
  }

  // Delete all the assets of a specific user
  public async deleteUsersAssets(userId: string): Promise<number> {
    // Delete the assets of the user
    const userAssets = await this.query('owner', userId);
    const assetsIds = userAssets ? userAssets.map((asset) => asset._id) : [];
    const assetsDeleted = await this.deleteBatch(assetsIds);
    return assetsDeleted ? assetsDeleted.length : 0;
  }

  // Delete all the assets in a specific room
  public async deleteAssetsInRoom(roomId: string): Promise<number> {
    // Delete the assets on the room
    const roomAssets = await this.query('room', roomId);
    const assetIds = roomAssets ? roomAssets.map((asset) => asset._id) : [];
    const assetsDeleted = await this.deleteBatch(assetIds);
    return assetsDeleted ? assetsDeleted.length : 0;
  }

  /**
   * Remove asset files from disk. Every file belonging to an asset is named after
   * the original's UUID: "<uuid>.<ext>" (original), "<uuid>.<ext>.json" (metadata),
   * and "<uuid>-...webp/.json" (rendered PDF pages, image sizes, extracted text).
   * Best-effort: missing files are ignored and errors are logged, never thrown, so
   * a filesystem problem can't block the (already committed) database delete.
   */
  public deleteAssetFiles(assets: Pick<AssetSchema, 'file'>[]): void {
    if (assets.length === 0) return;
    const dir = config.public;
    // UUID basenames whose files should be removed (e.g. "<uuid>" from "<uuid>.pdf")
    const bases = assets.map((a) => path.basename(a.file, path.extname(a.file)));
    try {
      if (!fs.existsSync(dir)) return;
      for (const entry of fs.readdirSync(dir)) {
        // "<uuid>" matches an extensionless original, "<uuid>." the original + metadata, "<uuid>-" derived files
        if (bases.some((base) => entry === base || entry.startsWith(`${base}.`) || entry.startsWith(`${base}-`))) {
          try {
            fs.unlinkSync(path.join(dir, entry));
          } catch (err) {
            console.warn('Assets> could not remove file', entry, err);
          }
        }
      }
    } catch (err) {
      console.warn('Assets> failed to clean up asset files', err);
    }
  }

  // Transfer all the assets of a user to another user
  public async transferUsersAssets(oldUserId: string, newOwner: string): Promise<boolean> {
    // Get all the assets of the user
    const userAssets = await this.query('owner', oldUserId);
    const assetsIds = userAssets ? userAssets.map((asset) => asset._id) : [];
    // Update the owner field of the assets
    const assetsUpdated = await Promise.all(assetsIds.map((assetId) => this.update(assetId, newOwner, { owner: newOwner })));
    return assetsUpdated ? true : false;
  }
}

export const AssetsCollection = new SAGE3AssetsCollection();
