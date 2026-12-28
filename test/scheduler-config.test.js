import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import YAML from 'yaml';

const workflowText = fs.readFileSync('.github/workflows/fetch.yml', 'utf8');
const workflow = YAML.parse(workflowText);
const watchdogText = fs.readFileSync('.github/workflows/social-watchdog.yml', 'utf8');
const watchdog = YAML.parse(watchdogText);
const workerConfig = fs.readFileSync('cloudflare/wrangler.toml', 'utf8');

test('冬窗仅在北京时间17至8点定时更新社媒', () => {
  assert.match(workerConfig, /crons\s*=\s*\[\]/);
  assert.equal(workflow.on.schedule[0].cron, '17 0,9-23 * * *');
  assert.match(workflowText, /cp static\/winter.html site\/index.html/);
  assert.deepEqual(workflow.on.workflow_dispatch, {});
  assert.match(workflowText, /TZ=Asia\/Shanghai date \+%H/);
  assert.match(workflowText, /"\$BEIJING_HOUR" -ge 9/);
  assert.match(workflowText, /"\$BEIJING_HOUR" -le 16/);
  assert.equal(workflow.concurrency['cancel-in-progress'], true);
  assert.match(workflowText, /SITE_CLOSED: 'false'/);
  assert.match(workflowText, /if: \$\{\{ env\.SITE_CLOSED != 'true' \}\}/);
  assert.match(workflowText, /if \[ "\$SITE_CLOSED" != "true" \]; then/);
});

test('独立看门狗暂停定时运行，但保留手动检查能力', () => {
  assert.equal(watchdog.on.schedule, undefined);
  assert.deepEqual(watchdog.on.workflow_dispatch, {});
  assert.equal(watchdog.permissions.actions, 'write');
  assert.match(watchdogText, /data\.last_success/);
  assert.match(watchdogText, /50 \* 60 \* 1000/);
  assert.match(watchdogText, /actions\/workflows\/fetch\.yml\/dispatches/);
  assert.match(watchdogText, /TZ=Asia\/Shanghai date \+%H/);
});

test('GitHub 小时任务同时检查外租、社媒与一线队复盘新鲜度，定时抓取不重复部署互动 Worker', () => {
  assert.equal(
    workflow.jobs['fetch-deploy'].if,
    "${{ needs.freshness-check.outputs.should_run == 'true' }}",
  );
  assert.match(workflowText, /maxAge: 90 \* 60 \* 1000/);
  assert.match(workflowText, /maxAge: 50 \* 60 \* 1000/);
  assert.match(workflowText, /Update loan schedule and post-match data/);
  assert.match(workflowText, /First-team analysis.+maxAge: 50 \* 60 \* 1000/);
  assert.match(workflowText, /Update first-team post-match analysis/);
  assert.match(workflowText, /node scripts\/fetch-first-team-analysis\.js/);
  assert.match(workflowText, /Update the trusted social feed/);
  assert.doesNotMatch(workflowText, /Fetch all sources|node scripts\/fetch\.js/);
  const deployWorker = workflow.jobs['fetch-deploy'].steps
    .find((step) => step.name === 'Deploy Cloudflare Worker');
  const verifyApis = workflow.jobs['fetch-deploy'].steps
    .find((step) => step.name === 'Verify interaction APIs');
  const pushOnlyAfterMirror = "${{ github.event_name == 'push' && env.CLOUDFLARE_API_TOKEN != '' && steps.mirror.outcome == 'success' }}";
  assert.equal(deployWorker.if, pushOnlyAfterMirror);
  assert.equal(verifyApis.if, pushOnlyAfterMirror);
});

test('两条发布路径互相独立并各自重试临时故障', () => {
  const steps = workflow.jobs['fetch-deploy'].steps.map((step) => step.name);
  assert.ok(
    steps.indexOf('Deploy to GitHub Pages') < steps.indexOf('Mirror to Cloudflare Pages'),
  );
  const deployPages = workflow.jobs['fetch-deploy'].steps
    .find((step) => step.name === 'Deploy to GitHub Pages');
  const retryPages = workflow.jobs['fetch-deploy'].steps
    .find((step) => step.name === 'Retry GitHub Pages deployment');
  const mirror = workflow.jobs['fetch-deploy'].steps
    .find((step) => step.name === 'Mirror to Cloudflare Pages');
  assert.equal(deployPages['continue-on-error'], true);
  assert.equal(deployPages.env.NODE_OPTIONS, '--use-system-ca');
  assert.equal(retryPages.if, "${{ steps.deployment.outcome == 'failure' }}");
  assert.equal(retryPages['continue-on-error'], true);
  assert.equal(mirror.if, "${{ always() && steps.assemble.outcome == 'success' && env.CLOUDFLARE_API_TOKEN != '' }}");
  assert.match(workflowText, /for attempt in 1 2 3/);
  assert.match(workflowText, /GitHub Pages 首次发布和自动重试均失败；Cloudflare 备用站已独立尝试更新/);
});
