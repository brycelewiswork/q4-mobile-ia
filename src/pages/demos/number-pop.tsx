import * as React from "react"
import { DemoSection } from "@/components/DemoSection"
import { Button } from "@/components/ui/button"
import { NumberPop } from "@/components/ui/number-pop"
import type { DemoEntry } from "./types"

const TWO_DECIMALS: Intl.NumberFormatOptions = { minimumFractionDigits: 2, maximumFractionDigits: 2 }
const CURRENCY: Intl.NumberFormatOptions = { style: "currency", currency: "USD", maximumFractionDigits: 0 }

function NumberPopDemo() {
  const [value, setValue] = React.useState(65.78)

  return (
    <DemoSection title="Number pop-in" lib="NumberPop" docsUrl="https://transitions.dev/">
      <p className="text-body text-label-secondary">
        Changed digits lift away and the new ones pop up from below with a small overshoot.
        Use <code>&lt;NumberPop value={"{n}"} format={"{…}"} /&gt;</code> from{" "}
        <code>@/components/ui/number-pop</code> for a stat that jumps to a new value; NumberFlow
        suits a value that counts. Rebuilt from transitions.dev's number pop-in.
      </p>
      <div className="flex flex-wrap items-baseline gap-x-inline-l gap-y-stack-xs">
        <NumberPop value={value} format={TWO_DECIMALS} className="text-display font-medium" />
        <NumberPop value={value * 120} format={CURRENCY} className="text-title text-label-secondary" />
      </div>
      <div className="flex flex-wrap gap-gutter-2xs">
        <Button size="sm" onClick={() => setValue(Math.round(Math.random() * 9999) / 100)}>
          Random
        </Button>
        <Button size="sm" variant="outline" onClick={() => setValue((v) => Math.round((v + 1) * 100) / 100)}>
          +1
        </Button>
      </div>
    </DemoSection>
  )
}

const entry: DemoEntry = {
  lib: "NumberPop",
  role: "digit pop-in",
  docsUrl: "https://transitions.dev/",
  Component: NumberPopDemo,
}
export default entry
