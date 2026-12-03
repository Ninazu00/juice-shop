/*
 * Copyright (c) 2014-2026 Bjoern Kimminich & the OWASP Juice Shop contributors.
 * SPDX-License-Identifier: MIT
 */

import path from 'node:path'
import { type Request, type Response, type NextFunction } from 'express'

import * as security from '../lib/insecurity'
import { challenges } from '../data/datacache'
import * as challengeUtils from '../lib/challengeUtils'

export function servePublicFiles () {
  return ({ params, query }: Request, res: Response, next: NextFunction) => {
    const file = params.file

    if (!file.includes('/')) {
      verify(file, res, next)
    } else {
      res.status(403)
      next(new Error('File names cannot contain forward slashes!'))
    }
  }

function verify (
  file: string,
  res: Response,
  next: NextFunction
) {
  if (
    !file ||
    file.includes('\0') ||
    /%00/i.test(file) ||
    /%2500/i.test(file)
  ) {
    return res.status(400).json({
      error: 'Invalid filename'
    })
  }

  if (
    !endsWithAllowlistedFileType(file) &&
    file !== 'incident-support.kdbx'
  ) {
    return res.status(403).json({
      error: 'Only .md and .pdf files are allowed!'
    })
  }

  challengeUtils.solveIf(
    challenges.directoryListingChallenge,
    () => file.toLowerCase() === 'acquisitions.md'
  )

  verifySuccessfulPoisonNullByteExploit(file)

  return res.sendFile(path.resolve('ftp/', file))
}

  function verifySuccessfulPoisonNullByteExploit (file: string) {
    challengeUtils.solveIf(challenges.easterEggLevelOneChallenge, () => { return file.toLowerCase() === 'eastere.gg' })
    challengeUtils.solveIf(challenges.forgottenDevBackupChallenge, () => { return file.toLowerCase() === 'package.json.bak' })
    challengeUtils.solveIf(challenges.forgottenBackupChallenge, () => { return file.toLowerCase() === 'coupons_2013.md.bak' })
    challengeUtils.solveIf(challenges.misplacedSignatureFileChallenge, () => { return file.toLowerCase() === 'suspicious_errors.yml' })

    challengeUtils.solveIf(challenges.nullByteChallenge, () => {
      const previouslySolvedViaPoisonNullByte = [
        challenges.easterEggLevelOneChallenge.solved,
        challenges.forgottenDevBackupChallenge.solved,
        challenges.forgottenBackupChallenge.solved,
        challenges.misplacedSignatureFileChallenge.solved
      ].some(Boolean)
      return previouslySolvedViaPoisonNullByte || file.toLowerCase() === 'encrypt.pyc'
    })
  }

  function endsWithAllowlistedFileType (param: string) {
    return param.endsWith('.md') || param.endsWith('.pdf')
  }
}
