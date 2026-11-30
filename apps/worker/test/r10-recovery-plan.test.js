import test from 'node:test';
import assert from 'node:assert/strict';
import { planRecovery } from '../src/store/recovery-plan.js';

test('R10 offline recovery never authorizes resubmission of unknown or legacy acknowledged jobs', () => {
  const cases=[
    [{job_id:'legacy',state:'queued'},null,'reconciliation_required'],
    [{job_id:'before',state:'queued'},{status:'reserved',submission_started:0},'review_unsubmitted'],
    [{job_id:'crash',state:'processing'},{status:'reserved',submission_started:1},'reconcile_without_resubmit'],
    [{job_id:'known',state:'processing',provider_request_id:'request'},{status:'unknown',submission_started:1},'observe_existing_request'],
    [{job_id:'expired',state:'expired'},{status:'unknown',submission_started:1,provider_request_id:'request'},'financial_reconciliation_only'],
    [{job_id:'complete',state:'succeeded'},{status:'settled',submission_started:1},'no_action'],
  ];
  for(const [job,reservation,expected] of cases) {
    const before=JSON.stringify({job,reservation});
    const plan=planRecovery(job,reservation);
    assert.equal(plan.action,expected); assert.equal(plan.execution_authorized,false);
    assert.equal(plan.allow_provider_submit,false); assert.equal(plan.allow_credit_release,false);
    assert.equal(JSON.stringify({job,reservation}),before);
  }
  assert.throws(()=>planRecovery(null),/INVALID_RECOVERY_INPUT/);
});
