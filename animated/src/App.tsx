import { useLayoutEffect, useState } from "react";
import { SmoothScrollProvider } from "./components/providers/SmoothScrollProvider";
import { Nav } from "./components/Nav";
import { MapHero } from "./components/sections/MapHero";
import { PriceStrip } from "./components/sections/PriceStrip";
import { RoomStory } from "./components/sections/RoomStory";
import { Money } from "./components/sections/Money";
import { Trains } from "./components/sections/Trains";
import { Links } from "./components/sections/Links";
import { Closing } from "./components/sections/Closing";
import { useDark } from "./lib/env";
import { useFx } from "./lib/fx";
import { useTrains } from "./lib/trains";
import type { Hall } from "./lib/room-items";

export default function App() {
  const fx = useFx(), trains = useTrains(), dark = useDark();
  const [hall, setHall] = useState<Hall>("lupton");
  useLayoutEffect(() => { document.documentElement.classList.toggle("dark", dark); }, [dark]);
  return (
    <SmoothScrollProvider>
      <Nav />
      <main>
        <MapHero hall={hall} onHall={setHall} />
        <PriceStrip hall={hall} fx={fx} trains={trains.data} />
        <RoomStory dark={dark} />
        <Money fx={fx} />
        <Trains fx={fx} {...trains} />
        <Links />
        <Closing />
      </main>
    </SmoothScrollProvider>
  );
}
