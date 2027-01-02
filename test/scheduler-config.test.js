import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import YAML from 'yaml';
import { retryState } from '../scripts/fetch-social-feed.js';

const workflowText = fs.readFileSync('.github/workflows/fetch.yml', 'utf8');
const workflow = YAML.parse(workflowText);
const watchdogText = fs.readFileSync('.github/workflows/social-watchdog.yml', 'utf8');
const watchdog = YAML.parse(watchdogText);
const workerConfig = fs.readFileSync('cloudflare/wrangler.toml', 'utf8');

test('GitHub 全天每十分钟检查本机更新，保留独立 Worker 兜底', () => {
  assert.ok(workerConfig.includes('["18,48 0,9-23 * * *", "18 1-8 * * *"]'));
  assert.deepEqual(workflow.on.schedule.map(s=>s.cron), ['5,15,25,35,45,55 * * * *']);
  assert.match(workflowText, /cp static\/winter.html site\/index.html/);
  assert.equal(workflow.on.workflow_dispatch.inputs.source.default,'manual');
  assert.equal(workflow.concurrency['cancel-in-progress'], false);
  assert.match(workflowText, /SITE_CLOSED: 'false'/);
  assert.match(workflowText, /if: \$\{\{ env\.SITE_CLOSED != 'true' \}\}/);
  assert.match(workflowText, /if \[ "\$SITE_CLOSED" != "true" \]; then/);
});

test('独立看门狗遵守故障退避，保留手动检查', () => {
  assert.equal(watchdog.on.schedule[0].cron,'7,37 * * * *');
  assert.deepEqual(watchdog.on.workflow_dispatch, {});
  assert.equal(watchdog.permissions.actions, 'write');
  assert.match(watchdogText, /data\.last_success/);
  assert.match(watchdogText, /data\.retry_after/);
  assert.match(watchdogText, /actions\/workflows\/fetch\.yml\/dispatches/);
  assert.match(watchdogText, /60 : 45/);
});

test('连续故障退避，备用报道不能重置 X 时间，恢复即清零',()=>{
  const initial='2026-12-30T01:00:00Z',now='2026-12-30T03:00:00Z';
  let state={sources:[{type:'twitter',last_success:initial},{type:'gnews',last_success:now}]};
  for(const delay of [15,30,60,60]){
    state=retryState(state,false,now);
    assert.equal(state.x_last_success,initial);
    assert.equal(Date.parse(state.retry_after)-Date.parse(now),delay*60000);
  }
  assert.deepEqual(retryState(state,true,now),{x_failures:0,retry_after:null,x_last_success:now});
});

test('GitHub 检查社媒新鲜度，定时抓取不重复部署互动 Worker', () => {
  assert.equal(
    workflow.jobs['fetch-deploy'].if,
    "${{ needs.freshness-check.outputs.should_run == 'true' }}",
  );
  assert.match(workflowText, /data\.retry_after/);
  assert.match(workflowText, /const minutes = 10;/);
  assert.match(workflowText, /Update loan schedule and post-match data/);
  assert.match(workflowText, /WINTER_ONLY: 'true'/);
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
