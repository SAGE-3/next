/**
 * Copyright (c) SAGE3 Development Team 2026. All Rights Reserved
 * University of Hawaii, University of Illinois Chicago, Virginia Tech
 *
 * Distributed under the terms of the SAGE3 License.  The full license is in
 * the file LICENSE, distributed as part of this software.
 */

import { SBAuthSchema } from '@sage3/sagebase';

import { checkAssetWrite } from './asset-rules';

const user: SBAuthSchema = { provider: 'google', providerId: 'g-1', id: 'user-1' };

describe('checkAssetWrite — generic asset write rules', () => {
  it('refuses a create (assets are made via the upload route)', () => {
    expect(checkAssetWrite({ action: 'create', body: { path: '/etc/passwd' } }, user)).toBeDefined();
  });

  it('refuses an update, blocking an asset path rewrite (issue #1465)', () => {
    expect(checkAssetWrite({ action: 'update', id: 'a1', body: { path: '/app/keys/jwt_private.pem' } }, user)).toBeDefined();
  });

  it('refuses an update even when the body looks harmless', () => {
    expect(checkAssetWrite({ action: 'update', id: 'a1', body: { metadata: 'x' } }, user)).toBeDefined();
  });

  it('allows a delete (gated separately by the role check)', () => {
    expect(checkAssetWrite({ action: 'delete', id: 'a1' }, user)).toBeUndefined();
  });
});
