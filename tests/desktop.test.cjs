const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { resourcePath } = require('../desktop/resources.cjs');

test('desktop serves only its own bundled resources', () => {
    const root = path.resolve('dist');
    assert.equal(resourcePath(root, 'buabui://app/'), path.join(root, 'index.html'));
    assert.equal(resourcePath(root, 'buabui://app/assets/main.js'), path.join(root, 'assets', 'main.js'));
    for (const url of ['https://app/index.html', 'buabui://other/index.html', 'buabui://app/%2e%2e%2fsecret', 'buabui://app/%5csecret', 'buabui://app/C:/secret', 'buabui://app/%00', 'buabui://app/%zz']) {
        assert.throws(() => resourcePath(root, url));
    }
});
