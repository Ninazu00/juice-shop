/*
 * Copyright (c) 2014-2026 Bjoern Kimminich & the OWASP Juice Shop contributors.
 * SPDX-License-Identifier: MIT
 */

import { type Request, type Response, type NextFunction } from 'express'
import { BasketItemModel } from '../models/basketitem'
import { QuantityModel } from '../models/quantity'


import * as utils from '../lib/utils'
import * as security from '../lib/insecurity'

interface RequestWithRawBody extends Request {
  rawBody: string
}

export function addBasketItem () {
  return async (req: Request, res: Response, next: NextFunction) => {
    const result = utils.parseJsonCustom((req as RequestWithRawBody).rawBody)
    const productIds = []
    const basketIds = []
    const quantities = []

    for (let i = 0; i < result.length; i++) {
      if (result[i].key === 'ProductId') {
        productIds.push(result[i].value)
      } else if (result[i].key === 'BasketId') {
        basketIds.push(result[i].value)
      } else if (result[i].key === 'quantity') {
        quantities.push(result[i].value)
      }
    }

    const user = security.authenticatedUsers.from(req)
    const requestedBasketId = basketIds[0]
    const parsedBasketId = Number(requestedBasketId)

    if (
       !user ||
       basketIds.length !== 1 ||
       !requestedBasketId ||
       requestedBasketId === 'undefined' ||
       !Number.isInteger(parsedBasketId) ||
       parsedBasketId !== Number(user.bid)
     ) {
       return res.status(401).send('{\'error\' : \'Invalid BasketId\'}')
      }

      const basketItem = {
        ProductId: productIds[productIds.length - 1],
        BasketId: parsedBasketId,
        quantity: quantities[quantities.length - 1]
     }
      const basketItemInstance = BasketItemModel.build(basketItem)
      try {
        const addedBasketItem = await basketItemInstance.save()
        res.json({ status: 'success', data: addedBasketItem })
      } catch (error) {
        next(error)
      }
    }
  }
}

export function quantityCheckBeforeBasketItemAddition () {
  return (req: Request, res: Response, next: NextFunction) => {
    void quantityCheck(req, res, next, req.body.ProductId, req.body.quantity).catch((error: Error) => {
      next(error)
    })
  }
}
export function quantityCheckBeforeBasketItemUpdate () {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const item = await BasketItemModel.findOne({ where: { id: req.params.id } })
      const user = security.authenticatedUsers.from(req)

      if (!user || !item || Number(item.BasketId) !== Number(user.bid)) {
        return res.status(401).json({ error: 'Invalid BasketId' })
      }

      if (req.body.BasketId !== undefined) {
      const requestedBasketId = Number(req.body.BasketId)

      if (!Number.isInteger(requestedBasketId) || requestedBasketId !== Number(user.bid)) {
      return res.status(401).json({ error: 'Invalid BasketId' })
     }
    }
      if (req.body.quantity) {
        void quantityCheck(req, res, next, item.ProductId, req.body.quantity).catch((error: Error) => {
          next(error)
        })
      } else {
        next()
      }
    } catch (error) {
      next(error)
    }
  }
}

async function quantityCheck (req: Request, res: Response, next: NextFunction, id: number, quantity: number) {
  const product = await QuantityModel.findOne({ where: { ProductId: id } })
  if (product == null) {
    throw new Error('No such product found!')
  }

  // is product limited per user and order, except if user is deluxe?
  if (!product.limitPerUser || (product.limitPerUser && product.limitPerUser >= quantity) || security.isDeluxe(req)) {
    if (product.quantity >= quantity) { // enough in stock?
      next()
    } else {
      res.status(400).json({ error: res.__('We are out of stock! Sorry for the inconvenience.') })
    }
  } else {
    res.status(400).json({ error: res.__('You can order only up to {{quantity}} items of this product.', { quantity: product.limitPerUser.toString() }) })
  }
}
