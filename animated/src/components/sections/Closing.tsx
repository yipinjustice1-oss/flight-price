import { TextReveal } from "../motion/TextReveal";
import { MagneticButton } from "../motion/MagneticButton";

export function Closing() {
  return (
    <section className="closing" aria-label="Covenant of the Cheap">
      <TextReveal as="p" className="display" text="Covenant of the Cheap" />
      <div>
        <p>First commandment: get the railcard. It was £35 for a year on 24 Dec, and takes a third off train fares.</p>
        <MagneticButton href="https://www.railcard.co.uk/16-25-railcard/">Apply for a 16-25 Railcard</MagneticButton>
      </div>
    </section>
  );
}
