import React from "react";
import "./CheckoutSteps.css";

const STEPS = [
  { num: 1, label: "Bag" },
  { num: 2, label: "Shipping & Payment" },
  { num: 3, label: "Confirmation" },
];

const CheckoutSteps = ({ activeStep = 1 }) => {
  return (
    <nav className="checkout-steps" aria-label="Checkout progress">
      <ol>
        {STEPS.map((step) => {
          const isActive = step.num === activeStep;
          const isDone = step.num < activeStep;
          return (
            <li
              key={step.num}
              className={`checkout-step ${isActive ? "active" : ""} ${isDone ? "done" : ""}`}
              aria-current={isActive ? "step" : undefined}
            >
              <span className="checkout-step-num" aria-hidden="true">
                {isDone ? "✓" : step.num}
              </span>
              <span className="checkout-step-label">{step.label}</span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
};

export default CheckoutSteps;
