import json
from pathlib import Path
from playwright.sync_api import sync_playwright

BASE = 'http://127.0.0.1:5592'
OUT = Path(__file__).parent / 'r11-pricing-repair-evidence'
OUT.mkdir(parents=True, exist_ok=True)

def luminance(rgb):
    channels = [value / 255 for value in rgb[:3]]
    linear = [value / 12.92 if value <= 0.04045 else ((value + 0.055) / 1.055) ** 2.4 for value in channels]
    return sum(value * factor for value, factor in zip(linear, [0.2126, 0.7152, 0.0722]))

def contrast(foreground, background):
    return (max(luminance(foreground), luminance(background)) + 0.05) / (min(luminance(foreground), luminance(background)) + 0.05)

def inspect(page):
    return page.evaluate('''() => {
      const rgb = (value) => (value.match(/[\\d.]+/g) || []).map(Number);
      const composedBackground = (element) => {
        const layers = [];
        for (let node = element; node; node = node.parentElement) layers.push(rgb(getComputedStyle(node).backgroundColor));
        let background = [255, 255, 255];
        for (const color of layers.reverse()) {
          const alpha = color.length === 4 ? color[3] : 1;
          background = background.map((channel, index) => color[index] * alpha + channel * (1 - alpha));
        }
        return background;
      };
      const colors = (selector) => {
        const element = document.querySelector(selector);
        return { color: rgb(getComputedStyle(element).color), background: composedBackground(element) };
      };
      const card = document.querySelector('.pricing-plan');
      const cta = card.querySelector('.pricing-plan-cta').getBoundingClientRect();
      return {
        viewport: [innerWidth, innerHeight],
        scrollWidth: document.documentElement.scrollWidth,
        cardBottom: card.getBoundingClientRect().bottom,
        firstCta: { top: cta.top, bottom: cta.bottom, height: cta.height },
        targets: [...document.querySelectorAll('.pricing-consumer a.hero-cta,.pricing-free-cta,[role=tab]')].map((element) => {
          const rect = element.getBoundingClientRect();
          return { label: element.textContent.trim(), height: rect.height, width: rect.width };
        }),
        inactiveTab: colors('[role=tab][aria-selected=false]'),
        free: colors('.pricing-free-entry span'),
        selected: document.querySelector('[role=tab][aria-selected=true]').id,
        active: document.activeElement.id
      };
    }''')

report = []
with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path='/usr/bin/google-chrome', headless=True, args=['--no-sandbox', '--disable-dev-shm-usage'])
    for width, height in [(1366, 768), (390, 844), (360, 844)]:
        context = browser.new_context(viewport={'width': width, 'height': height}, is_mobile=width < 600, has_touch=width < 600)
        page = context.new_page()
        console_errors, network_errors = [], []
        page.on('console', lambda message: console_errors.append(message.text) if message.type == 'error' else None)
        page.on('response', lambda response: network_errors.append({'url': response.url, 'status': response.status, 'type': response.request.resource_type}) if response.status >= 400 else None)
        page.on('requestfailed', lambda request: network_errors.append({'url': request.url, 'failure': request.failure, 'type': request.resource_type}))
        page.route('**/api/safety-status', lambda route: route.fulfill(status=200, content_type='application/json', body=json.dumps({'guard_version': 'r10-protective-v1', 'checkout_paused': True, 'provider_submit_paused': True})))
        page.route('**/api/auth/account', lambda route: route.fulfill(status=200, content_type='application/json', body=json.dumps({'authenticated': False})))
        page.goto(BASE + '/pricing/', wait_until='networkidle')
        page.locator('[data-guard-loaded="true"]').wait_for()
        assert page.get_by_text('New purchases and restorations are temporarily paused.').is_visible()
        default = inspect(page)
        default['inactiveTab']['contrast'] = contrast(default['inactiveTab']['color'], default['inactiveTab']['background'])
        default['free']['contrast'] = contrast(default['free']['color'], default['free']['background'])
        assert default['scrollWidth'] <= width
        assert default['inactiveTab']['contrast'] >= 4.5
        assert default['free']['contrast'] >= 4.5
        assert all(target['height'] >= 44 for target in default['targets'])
        if width == 1366:
            assert default['firstCta']['top'] >= 0 and default['firstCta']['bottom'] <= height
        if width == 390:
            assert default['cardBottom'] <= height
        page.screenshot(path=str(OUT / f'pricing-{width}-one-time-fold.png'))
        page.get_by_role('tab', name='Monthly plans').click()
        monthly = inspect(page)
        assert page.locator('.pricing-plan').count() == 2
        assert monthly['scrollWidth'] <= width
        assert all(target['height'] >= 44 for target in monthly['targets'])
        if width == 1366:
            assert monthly['firstCta']['top'] >= 0 and monthly['firstCta']['bottom'] <= height
        page.screenshot(path=str(OUT / f'pricing-{width}-monthly-fold.png'))
        monthly_tab = page.get_by_role('tab', name='Monthly plans')
        monthly_tab.focus()
        page.keyboard.press('ArrowLeft')
        page.wait_for_function("document.activeElement?.id === 'pricing-tab-one_time'")
        keyboard = inspect(page)
        assert keyboard['selected'] == 'pricing-tab-one_time'
        assert keyboard['active'] == 'pricing-tab-one_time'
        page.get_by_test_id('tier-cta-pack_small').focus()
        page.keyboard.press('Enter')
        page.wait_for_url(BASE + '/contact/')
        assert page.locator('h1').inner_text().startswith('Contact')
        report.append({'viewport': [width, height], 'default': default, 'monthly': monthly, 'keyboard': keyboard, 'cta_path': page.url, 'console_errors': console_errors, 'network_errors': network_errors})
        context.close()
    browser.close()

assert all(not row['console_errors'] and not row['network_errors'] for row in report)
(OUT / 'browser-report.json').write_text(json.dumps(report, indent=2))
print(json.dumps(report, indent=2))
