/**
 * Copyright (c) SAGE3 Development Team 2022. All Rights Reserved
 * University of Hawaii, University of Illinois Chicago, Virginia Tech
 *
 * Distributed under the terms of the SAGE3 License.  The full license is in
 * the file LICENSE, distributed as part of this software.
 */

/**
 * Node Built-in Modules
 */
import * as fs from 'fs';
import * as path from 'path';

/**
 * Return the URL for a given asset
 *
 * @export
 * @param {string} filename
 * @returns {string}
 */
export function getStaticAssetUrl(filename: string): string {
  return `api/assets/static/${filename}`;
}

/**
 * Test if a given file exists
 *
 * @export
 * @param {string} filename
 * @returns {boolean}
 */
export function fileExist(filename: string): boolean {
  try {
    fs.accessSync(filename, fs.constants.R_OK);
    return true;
  } catch (err) {
    return false;
  }
}

/**
 * Test whether a target path resolves to a location inside a base directory.
 *
 * Both arguments are resolved to absolute paths first, so this is safe against
 * `..` segments, absolute overrides, and relative inputs. The base directory
 * itself is not considered "inside" (a directory is not a file within itself).
 *
 * Use this to contain any filesystem access whose path comes from user input or
 * from a database document a user can write (e.g. an asset's stored `path`).
 *
 * @export
 * @param {string} baseDir  The directory the target must stay within
 * @param {string} targetPath  The path to validate
 * @returns {boolean} true when targetPath is strictly inside baseDir
 */
export function isPathInside(baseDir: string, targetPath: string): boolean {
  const resolvedBase = path.resolve(baseDir);
  const resolvedTarget = path.resolve(targetPath);
  return resolvedTarget.startsWith(resolvedBase + path.sep);
}
