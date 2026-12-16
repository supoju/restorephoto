/** @jest-environment node */
import render from '@/entry-server';

const guidePath = '/how-to-unblur-a-photo';

function mainContent(path: string) {
  const html = render(path);
  const main = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/);
  expect(main).not.toBeNull();
  return main![1];
}

test.each(['/guides/how-to-restore-old-photos/', '/tools/crop-rotate-photo/'])(
  '%s links from its content to the unblur guide and onward to the face tool',
  source => {
    const entry = mainContent(source).match(/<a href="([^"]+)">how to unblur a photo<\/a>/i);
    expect(entry?.[1]).toBe(guidePath);

    const guide = mainContent(entry![1]);
    expect(guide.match(/<h1\b/g)).toHaveLength(1);
    expect(guide).toContain('<h1>How to Unblur a Photo</h1>');
    const portrait = guide.match(/<a href="([^"]+)">try Face Enhancer for a blurry portrait<\/a>/);
    expect(portrait?.[1]).toBe('/restore-blurry-face-photo/');

    const tool = mainContent(portrait![1]);
    expect(tool).toContain('<h1>Restore Blurry Face Photos</h1>');
    expect(tool).toContain('id="restore-photo"');
    expect(tool).toContain('data-testid="upload-tool"');
    expect(tool).not.toContain('data-restoration-type="old_photo"');
  }
);

test('the opening advice protects the original and explains how to check the edit', () => {
  const guide = mainContent(guidePath);
  const hero = guide.split('</header>')[0];
  expect(hero).toContain('Keep the original untouched');
  expect(hero).toContain('working copy');
  expect(hero).toContain('sharpening');
  expect(hero).toContain('100% zoom');
  expect(guide).toContain('Compare at the original size before saving');
  expect(guide).toContain('Keep the original pixel dimensions');
  expect(guide).toContain('new filename');
  expect(guide).not.toContain('data-testid="upload-tool"');
});

test.each([
  ['motion-blur', 'motion blur', 'Find a steadier frame'],
  ['missed-focus', 'missed focus', 'Check another shot first'],
  ['compression', 'compression', 'Get the original file'],
  ['scan-quality', 'scanning problems', 'Make a better copy first']
])('the %s jump leads to a diagnosis, ordered actions and a stopping point', (id, problem, action) => {
  const guide = mainContent(guidePath);
  expect(guide).toContain(`href="#${id}"`);
  const section = guide.split(`id="${id}"`)[1]?.split('</section>')[0];
  expect(section).toBeDefined();
  expect(section).toMatch(new RegExp(`<h2[^>]*>[^<]*${problem}</h2>`));
  expect(section).toContain('<p>');
  expect(section).toContain('<ol>');
  expect(section).toContain(action);
  expect(section).toContain('<strong>Stop ');
});
