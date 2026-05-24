/**
 * Zod global error map — translates the default English error messages
 * (e.g. "String must contain at least 3 character(s)") to Uzbek.
 *
 * Imported once at app bootstrap (in providers.tsx) via z.setErrorMap().
 * Individual schemas can still override with their own messages.
 */

import { z, type ZodErrorMap } from 'zod'

export const uzErrorMap: ZodErrorMap = (issue, ctx) => {
  switch (issue.code) {
    case z.ZodIssueCode.invalid_type:
      if (issue.received === 'undefined' || issue.received === 'null') {
        return { message: 'Bu maydon to\'ldirilishi shart' }
      }
      return { message: `Noto'g'ri qiymat turi` }

    case z.ZodIssueCode.too_small:
      if (issue.type === 'string') {
        if (issue.minimum === 1) return { message: 'Bu maydon to\'ldirilishi shart' }
        return { message: `Kamida ${issue.minimum} ta belgi bo'lsin` }
      }
      if (issue.type === 'number') {
        return { message: `Qiymat ${issue.minimum} dan katta bo'lsin` }
      }
      if (issue.type === 'array') {
        return { message: `Kamida ${issue.minimum} ta element kerak` }
      }
      break

    case z.ZodIssueCode.too_big:
      if (issue.type === 'string') {
        return { message: `${issue.maximum} ta belgidan oshmasin` }
      }
      if (issue.type === 'number') {
        return { message: `Qiymat ${issue.maximum} dan kichik bo'lsin` }
      }
      if (issue.type === 'array') {
        return { message: `${issue.maximum} ta elementdan oshmasin` }
      }
      break

    case z.ZodIssueCode.invalid_string:
      if (issue.validation === 'email') return { message: 'To\'g\'ri email kiriting' }
      if (issue.validation === 'url') return { message: 'To\'g\'ri URL kiriting' }
      if (issue.validation === 'uuid') return { message: 'Noto\'g\'ri format' }
      break

    case z.ZodIssueCode.invalid_enum_value:
      return { message: 'Variantlardan birini tanlang' }

    case z.ZodIssueCode.custom:
      return { message: issue.message ?? 'Noto\'g\'ri qiymat' }
  }

  return { message: ctx.defaultError }
}
