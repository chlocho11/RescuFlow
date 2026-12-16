// UI component for Town Filter.
import { useId, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { searchHomeAreas, type HomeArea } from "../../pages/citizen/homeAreas";

// Handles Town Filter for this feature.
export function TownFilter({
  value,
  allowAll,
  onChange,
}: {
  value: HomeArea | "All stations";
  allowAll?: boolean;
  onChange(town: HomeArea | "All stations"): void;
}) {
  const [query, setQuery] = useState<string | null>(null);
  const [index, setIndex] = useState(-1);
  const id = useId();
  const towns: (HomeArea | "All stations")[] = searchHomeAreas(query ?? "");
  if (allowAll && "all stations".includes((query ?? "").trim().toLowerCase()))
    towns.unshift("All stations");
  // Handles close for this feature.
  function close() {
    setQuery(null);
    setIndex(-1);
  }
  // Handles choose for this feature.
  function choose(town: HomeArea | "All stations") {
    onChange(town);
    close();
  }
  return (
    <div
      className="map-town-filter"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) close();
      }}
    >
      <label htmlFor={id}>Filter by</label>
      <div className="map-town-input">
        <input
          id={id}
          role="combobox"
          autoComplete="off"
          aria-autocomplete="list"
          aria-expanded={query !== null}
          aria-controls={id + "-list"}
          aria-activedescendant={index >= 0 ? id + index : undefined}
          value={query ?? value}
          placeholder={value}
          onClick={() => {
            if (query === null) setQuery("");
          }}
          onChange={(event) => {
            setQuery(event.target.value);
            setIndex(-1);
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.stopPropagation();
              close();
            }
            if (event.key === "ArrowDown" || event.key === "ArrowUp") {
              event.preventDefault();
              if (query === null) setQuery("");
              const next = Math.min(
                towns.length - 1,
                Math.max(0, index + (event.key === "ArrowDown" ? 1 : -1)),
              );
              setIndex(next);
              requestAnimationFrame(() =>
                document
                  .getElementById(id + next)
                  ?.scrollIntoView?.({ block: "nearest" }),
              );
            }
            if (
              event.key === "Enter" &&
              query !== null &&
              towns[index < 0 ? 0 : index]
            ) {
              event.preventDefault();
              choose(towns[index < 0 ? 0 : index]);
            }
          }}
        />
        <ChevronDown aria-hidden="true" size={17} />
      </div>
      {query !== null && (
        <ul role="listbox" id={id + "-list"} aria-label="Towns">
          {towns.map((town, i) => (
            <li
              key={town}
              id={id + i}
              role="option"
              aria-selected={town === value}
              data-active={i === index}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => choose(town)}
            >
              {town}
              {town === value && <Check size={16} />}
            </li>
          ))}
          {!towns.length && <li role="presentation">No matching towns</li>}
        </ul>
      )}
    </div>
  );
}
