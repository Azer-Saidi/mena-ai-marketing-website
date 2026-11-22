import { isReplyApprovedForCopy } from '../reply-bot/rules.mjs'

export function canCopyInboxReply(status) {
  return isReplyApprovedForCopy(status)
}

export function canApproveInboxReply(warnings = {}, claimsConfirmed = false, expiredOffer = false) {
  return !expiredOffer && !(Object.values(warnings).some(Boolean) && !claimsConfirmed)
}

export function shouldShowConversation(source, showTestData = false) {
  return source !== 'test' || showTestData
}

export function shouldDeleteTestData(confirmed, testCount) {
  return confirmed === true && testCount > 0
}

export function updateInboxQuery(currentSearch, values) {
  const params = new URLSearchParams(currentSearch)
  for (const [key, value] of Object.entries(values)) {
    if (value) params.set(key, value)
    else params.delete(key)
  }
  return params.toString()
}

export function expiredOfferWarning(message = '', reply = '', offers = [], now = new Date()) {
  const combined = `${message} ${reply}`.toLocaleLowerCase()
  const expired = offers.find((offer) => offer.is_approved && new Date(offer.end_date).getTime() < now.getTime() && [offer.name, offer.discount].some((value) => value && combined.includes(String(value).toLocaleLowerCase())))
  return expired ? { name: expired.name, end_date: expired.end_date } : null
}
