import React, { Suspense, lazy } from "react";

// three.js is large, so the 3D pieces load in their own chunk after the page is usable.
const LogoCoinImpl = lazy(() => import("./LogoCoin.jsx"));
const HorizonBackgroundImpl = lazy(() => import("./HorizonBackground.jsx"));

export function LogoCoin({ size = 36, ...rest }) {
  const placeholder = (
    <img src="/aurak-logo.png" alt="" aria-hidden="true" width={size} height={size}
      style={{ width: size, height: size }} className="rounded-full" />
  );
  return (
    <Suspense fallback={placeholder}>
      <LogoCoinImpl size={size} {...rest} />
    </Suspense>
  );
}

export function HorizonBackground(props) {
  return (
    <Suspense fallback={null}>
      <HorizonBackgroundImpl {...props} />
    </Suspense>
  );
}
