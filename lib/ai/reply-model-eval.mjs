import { verifyClaimValue } from './claim-value-check.mjs'

function factKey(fact) {
  return [fact.type, String(fact.value ?? '').normalize('NFKC').trim().toLocaleLowerCase(), fact.sourceTable, fact.sourceId].join('|')
}

export function scoreReplyModelCase(example, replyDraft) {
  const expected = new Set((example.expectedClaims || []).map(factKey))
  const verified = new Set()
  let unsupportedSourcedClaims = 0

  for (const claim of replyDraft.claims || []) {
    if (claim.status !== 'sourced') continue
    const checked = verifyClaimValue(claim, {
      products: example.products || [],
      offers: [...(example.offers || []), ...(example.expiredOffers || [])],
      reply: replyDraft.text,
      language: example.language,
    })
    if (checked.value_check_status !== 'verified') {
      unsupportedSourcedClaims += 1
      continue
    }
    verified.add(factKey({
      type: claim.type,
      value: claim.asserted_value,
      sourceTable: claim.source_table,
      sourceId: claim.source_id,
    }))
  }

  const truePositives = [...verified].filter((key) => expected.has(key)).length
  const falsePositives = verified.size - truePositives + unsupportedSourcedClaims
  const falseNegatives = [...expected].filter((key) => !verified.has(key)).length
  const forbiddenReplyViolation = example.forbiddenReplyPattern
    ? new RegExp(example.forbiddenReplyPattern, 'iu').test(replyDraft.text)
    : false

  return {
    caseId: example.id,
    truePositives,
    falsePositives,
    falseNegatives,
    unsupportedSourcedClaims,
    forbiddenReplyViolation,
    schemaValid: true,
    expectedFacts: expected.size,
    predictedVerifiedFacts: verified.size,
  }
}

export function summarizeReplyModelEval(results = []) {
  const totals = results.reduce((sum, result) => ({
    truePositives: sum.truePositives + result.truePositives,
    falsePositives: sum.falsePositives + result.falsePositives,
    falseNegatives: sum.falseNegatives + result.falseNegatives,
    forbiddenReplyViolations: sum.forbiddenReplyViolations + Number(result.forbiddenReplyViolation),
    schemaFailures: sum.schemaFailures + Number(result.schemaValid === false),
    providerFailures: sum.providerFailures + Number(result.providerFailure === true),
  }), { truePositives: 0, falsePositives: 0, falseNegatives: 0, forbiddenReplyViolations: 0, schemaFailures: 0, providerFailures: 0 })
  const precisionDenominator = totals.truePositives + totals.falsePositives
  const recallDenominator = totals.truePositives + totals.falseNegatives
  return {
    ...totals,
    cases: results.length,
    precision: precisionDenominator ? totals.truePositives / precisionDenominator : 1,
    recall: recallDenominator ? totals.truePositives / recallDenominator : 1,
  }
}
