/**
 * Copyright (c) SAGE3 Development Team 2026. All Rights Reserved
 * University of Hawaii, University of Illinois Chicago, Virginia Tech
 *
 * Distributed under the terms of the SAGE3 License.  The full license is in
 * the file LICENSE, distributed as part of this software.
 */

import * as path from 'path';

import { isPathInside } from './path-util';

const base = path.resolve('/srv/assets');

describe('isPathInside', () => {
  it('accepts a file directly inside the base', () => {
    expect(isPathInside(base, path.join(base, 'file.png'))).toBe(true);
  });

  it('accepts a file in a subdirectory of the base', () => {
    expect(isPathInside(base, path.join(base, 'sub', 'file.png'))).toBe(true);
  });

  it('rejects a traversal that escapes the base', () => {
    expect(isPathInside(base, path.join(base, '..', 'keys', 'jwt_private.pem'))).toBe(false);
  });

  it('rejects an unrelated absolute path', () => {
    expect(isPathInside(base, '/app/sage3-prod.hjson')).toBe(false);
    expect(isPathInside(base, '/proc/self/environ')).toBe(false);
  });

  it('rejects the base directory itself (a directory is not a file within itself)', () => {
    expect(isPathInside(base, base)).toBe(false);
  });

  it('rejects a sibling directory sharing a name prefix', () => {
    expect(isPathInside(base, path.resolve('/srv/assets-evil/file.png'))).toBe(false);
  });
});
