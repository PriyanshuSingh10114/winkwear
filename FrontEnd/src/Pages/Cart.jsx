import React from 'react'
import CartItems from '../Components/CartItems/CartItems'
import CheckoutSteps from '../Components/CheckoutSteps/CheckoutSteps'
import SEO from '../Components/SEO/SEO'

const Cart = () => {
  return (
    <div>
      <SEO title="Shopping Cart | Wink & Wear" robots="noindex, nofollow" />
      <CheckoutSteps activeStep={1} />
      <CartItems/>
    </div>
  )
}

export default Cart
