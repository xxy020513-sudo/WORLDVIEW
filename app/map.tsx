import { geoNaturalEarth1, geoPath } from "d3-geo";
import { feature } from "topojson-client";
import atlas from "world-atlas/countries-110m.json";
import type { Topology, GeometryCollection } from "topojson-specification";
const world = atlas as unknown as Topology<{ countries: GeometryCollection }>;
const regions = feature(world, world.objects.countries).features.filter(
  (f) => f.id !== "010",
);
const projection = geoNaturalEarth1().fitExtent(
  [
    [10, 10],
    [790, 370],
  ],
  { type: "FeatureCollection", features: regions },
);
const path = geoPath(projection);
import zh from "i18n-iso-countries/langs/zh.json";
import iso from "i18n-iso-countries";
iso.registerLocale(zh);
const shapes = regions.map((f) => ({
  name: iso.getName(String(f.id), "zh") || "其他地区",
  d: path(f) || "",
}));
const pins: [string, number, number, boolean][] = [
  ["美国", -100, 39, true],
  ["中国", 108, 33, true],
  ["日本", 140, 37, false],
  ["巴西", -50, -12, false],
  ["德国", 15, 55, false],
  ["瑞士", 5, 44, true],
];
export function WorldMap({
  choose,
  visible,
}: {
  visible?: string[];
  choose?: (country: string) => void;
}) {
  return (
    <div className="atlas">
      <svg viewBox="0 0 800 380" aria-label="选择国家或地区">
        <defs>
          <pattern
            id="points"
            width="6"
            height="6"
            patternUnits="userSpaceOnUse"
          >
            <circle cx="3" cy="3" r="2.35" fill="#79aafa" />
          </pattern>
        </defs>
        {shapes.map(({ name, d }, i) => (
          <a
            key={i}
            onClick={(e) => {
              e.preventDefault();
              choose?.(name);
            }}
            tabIndex={-1}
          >
            <title>{name}</title>
            <path d={d} fill="url(#points)" pointerEvents="all" />
          </a>
        ))}
      </svg>
      {pins
        .filter(([name]) => !visible || visible.includes(name))
        .map(([name, lon, lat, major]) => {
          const [x, y] = projection([lon, lat])!;
          return (
            <a
              key={name}
              role="button"
              tabIndex={choose ? 0 : -1}
              onKeyDown={(e) => {
                if (e.key === "Enter") choose?.(name);
              }}
              onClick={() => choose?.(name)}
              aria-label={name}
              title={name}
              className={"pin " + (major && !visible ? "major" : "")}
              style={{ left: x / 8 + "%", top: y / 3.8 + "%" }}
            />
          );
        })}
    </div>
  );
}
