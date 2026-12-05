
/*
 * Copyright (c) 2014-2026 Bjoern Kimminich & the OWASP Juice Shop contributors.
 * SPDX-License-Identifier: MIT
 */

import { type Request, type Response, type NextFunction } from 'express'

import * as challengeUtils from '../lib/challengeUtils'
import { challenges } from '../data/datacache'
import * as security from '../lib/insecurity'
import * as db from '../data/mongodb'

// vuln-code-snippet start noSqlReviewsChallenge forgedReviewChallenge
export function updateProductReviews () {
  return (req: Request, res: Response, next: NextFunction) => {
    const user = security.authenticatedUsers.from(req) // vuln-code-snippet vuln-line forgedReviewChallenge

    const { id, message } = req.body

    if (
      !user ||
      typeof id !== 'string' ||
      id.trim() === '' ||
      typeof message !== 'string' ||
      message.trim() === ''
    ) {
      res.status(400).json({ error: 'Invalid review data' })
      return
    }

    db.reviewsCollection.update( // vuln-code-snippet neutral-line forgedReviewChallenge
      { _id: id }, // vuln-code-snippet vuln-line noSqlReviewsChallenge forgedReviewChallenge
      { $set: { message } },
      { multi: false } // vuln-code-snippet vuln-line noSqlReviewsChallenge
    ).then(
      (result: { modified: number, original: Array<{ author: any }> }) => {
        challengeUtils.solveIf( // vuln-code-snippet hide-line
          challenges.forgedReviewChallenge,
          () => {
            return result.original[0] &&
              result.original[0].author !== user.data.email &&
              result.modified === 1
          }
        )

        res.json(result)
      }, (err: unknown) => {
        res.status(500).json(err)
      })
  }
}
// vuln-code-snippet end noSqlReviewsChallenge forgedReviewChallenge
