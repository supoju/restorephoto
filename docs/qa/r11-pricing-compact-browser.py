from pathlib import Path
import json, sys
from playwright.sync_api import sync_playwright

base, out_arg = sys.argv[1], sys.argv[2]
out = Path(out_arg); out.mkdir(parents=True, exist_ok=True)
report = []
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path='/usr/bin/google-chrome', headless=True, args=['--no-sandbox', '--disable-dev-shm-usage'])
    for width, height in [(1366, 768), (390, 844), (360, 844)]:
        context = browser.new_context(viewport={'width': width, 'height': height})
        page = context.new_page()
        console = []
        failed_requests = []
        page.on('console', lambda msg: console.append({'type': msg.type, 'text': msg.text}) if msg.type == 'error' else None)
        page.on('response', lambda response: failed_requests.append({'url': response.url, 'status': response.status, 'initiator': response.request.resource_type}) if response.status >= 400 else None)
        page.on('requestfailed', lambda request: failed_requests.append({'url': request.url, 'status': None, 'initiator': request.resource_type, 'failure': request.failure}))
        page.route('**/api/safety-status', lambda route: route.fulfill(status=200, content_type='application/json', body=json.dumps({'guard_version':'r10-protective-v1','checkout_paused':True,'provider_submit_paused':True})))
        page.route('**/api/auth/account', lambda route: route.fulfill(status=200, content_type='application/json', body=json.dumps({'authenticated':False})))
        page.goto(base + '/pricing/', wait_until='load')
        page.locator('[data-guard-loaded="true"]').wait_for()
        assert ' '.join(page.locator('[role="status"]').inner_text().split()) == 'New purchases and restorations are temporarily paused. Get help with your plan'
        assert page.locator('.pricing-plan').count() == 2
        page.screenshot(path=str(out / f'pricing-{width}-fold.png'))
        page.screenshot(path=str(out / f'pricing-{width}-full.png'), full_page=True)
        overflow = page.evaluate('document.documentElement.scrollWidth > window.innerWidth')
        if width == 1366:
            card = page.locator('.pricing-plan').first.bounding_box()
            assert card and card['y'] < height and card['y'] + card['height'] > 0
        if width == 390:
            card = page.locator('.pricing-plan').first.bounding_box()
            assert card and card['y'] >= 0 and card['y'] + card['height'] <= height
        page.get_by_role('tab', name='Monthly plans').click()
        assert page.locator('[role="tab"][aria-selected="true"]').inner_text() == 'Monthly plans'
        assert page.locator('.pricing-plan').count() == 2
        page.locator('.pricing-plan-cta').first.click()
        page.wait_for_url(base + '/contact/')
        report.append({'viewport':[width,height], 'overflow':overflow, 'monthly_cards':2, 'cta_path':page.url, 'console_errors':console, 'failed_requests':failed_requests})
        context.close()
    browser.close()
(out / 'browser-report.json').write_text(json.dumps(report, indent=2))
assert all(not row['overflow'] for row in report)
assert all(not row['console_errors'] for row in report)
assert all(not row['failed_requests'] for row in report)
print(json.dumps(report, indent=2))
