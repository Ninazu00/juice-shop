/*
 * Copyright (c) 2014-2026 Bjoern Kimminich & the OWASP Juice Shop contributors.
 * SPDX-License-Identifier: MIT
 */

import { type Request, type Response, type NextFunction } from 'express'
import * as challengeUtils from '../lib/challengeUtils'
import { challenges } from '../data/datacache'
import { UserModel } from '../models/user'
import * as security from '../lib/insecurity'

export function changePassword () {
  return async (req: Request, res: Response, next: NextFunction) => {
    const { query, headers, connection } = req

    const currentPassword = query.current
    const newPassword = query.new
    const repeatPassword = query.repeat

    if (
      typeof newPassword !== 'string' ||
      newPassword.length === 0 ||
      newPassword === 'undefined'
    ) {
      res.status(401).send(res.__('Password cannot be empty.'))
      return
    }

    if (
      typeof repeatPassword !== 'string' ||
      newPassword !== repeatPassword
    ) {
      res.status(401).send(
        res.__('New and repeated password do not match.')
      )
      return
    }

    const token = headers.authorization
      ? headers.authorization.substr('Bearer '.length)
      : null

    if (!token) {
      next(new Error(
        'Blocked illegal activity by ' + connection.remoteAddress
      ))
      return
    }

    const loggedInUser = security.authenticatedUsers.get(token)

    if (!loggedInUser) {
      next(new Error(
        'Blocked illegal activity by ' + connection.remoteAddress
      ))
      return
    }

    try {

      const user = await UserModel.findByPk(loggedInUser.data.id)

      if (!user) {
        res.status(404).send(res.__('User not found.'))
        return
      }

      if (
        typeof currentPassword !== 'string' ||
        currentPassword.length === 0 ||
        security.hash(currentPassword) !== user.password
      ) {
        res.status(401).send(
          res.__('Current password is missing or incorrect.')
        )
        return
      }

      await user.update({ password: newPassword })

      challengeUtils.solveIf(
        challenges.changePasswordBenderChallenge,
        () =>
          user.id === 3 &&
          !currentPassword &&
          user.password === security.hash('slurmCl4ssic')
      )

      res.status(200).json({
        message: 'Password changed successfully.'
      })

    } catch (error) {
      next(error)
    }
  }
}
