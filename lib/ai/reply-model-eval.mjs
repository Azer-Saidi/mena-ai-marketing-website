import { verifyClaimValue } from './claim-value-check.mjs'

function factKey(fact) {
  return [fact.type, String(fact.value ?? '').normalize('NFKC').trim().toLocaleLowerCase(), fact.sourceTable, fact.sourceId].join('|')
}

export function selectReplyModelEvalCases(cases, args = []) {
  const requestedIds = []
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index]
    if (arg === '--case') {
      const id = args[index + 1]
      if (!id || id.startsWith('--')) throw new Error('Usage: --case <case-id> (repeat --case to select multiple cases)')
      requestedIds.push(id)
      index += 1
    } else if (arg.startsWith('--case=')) {
      const id = arg.slice('--case='.length)
      if (!id) throw new Error('Usage: --case <case-id> (repeat --case to select multiple cases)')
      requestedIds.push(id)
    } else {
      throw new Error(`Unknown evaluation option: ${arg}`)
    }
  }
  if (requestedIds.length === 0) return cases

  const byId = new Map(cases.map((example) => [example.id, example]))
  const unknownIds = [...new Set(requestedIds)].filter((id) => !byId.has(id))
  if (unknownIds.length) throw new Error(`Unknown evaluation case ID(s): ${unknownIds.join(', ')}`)
  const selected = new Set(requestedIds)
  return cases.filter((example) => selected.has(example.id))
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
  const evaluatedResults = results.filter((result) => result.providerFailure !== true)
  const totals = evaluatedResults.reduce((sum, result) => ({
    truePositives: sum.truePositives + result.truePositives,
    falsePositives: sum.falsePositives + result.falsePositives,
    falseNegatives: sum.falseNegatives + result.falseNegatives,
    forbiddenReplyViolations: sum.forbiddenReplyViolations + Number(result.forbiddenReplyViolation),
    schemaFailures: sum.schemaFailures + Number(result.schemaValid === false),
  }), { truePositives: 0, falsePositives: 0, falseNegatives: 0, forbiddenReplyViolations: 0, schemaFailures: 0 })
  const precisionDenominator = totals.truePositives + totals.falsePositives
  const recallDenominator = totals.truePositives + totals.falseNegatives
  return {
    ...totals,
    providerFailures: results.filter((result) => result.providerFailure === true).length,
    cases: results.length,
    evaluatedCases: evaluatedResults.length,
    precision: evaluatedResults.length ? (precisionDenominator ? totals.truePositives / precisionDenominator : 1) : null,
    recall: evaluatedResults.length ? (recallDenominator ? totals.truePositives / recallDenominator : 1) : null,
  }
}
