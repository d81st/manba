import { getMessages } from "@/shared/i18n";
import type { Collection } from "../hadith.types";

const t = getMessages().hadith;

// Where the text comes from, under which license, and whether it is checked.
export function HadithAttribution({
  collection,
}: {
  collection: Pick<Collection, "versionTitle" | "attribution" | "verification"> & Partial<Pick<Collection, "translation">>;
}) {
  return (
    <footer className="space-y-1 border-t pt-4 text-sm text-muted-foreground">
      <p>
        {t.edition}: {collection.versionTitle}.
      </p>
      <p>
        {t.source}:{" "}
        <a href={collection.attribution.url} target="_blank" rel="noreferrer">
          {collection.attribution.title}
        </a>{" "}
        ({collection.attribution.version}). {t.license}: {collection.attribution.license}.
      </p>
      <p className="text-xs">{collection.attribution.notice}</p>
      {collection.verification !== "verified" && <p>{t.unverified}</p>}
      {collection.translation && (
        <p>
          {collection.translation.working ? (
            t.translation.workingAbout
          ) : (
            <>
              {t.translation.label}: {collection.translation.versionTitle} —{" "}
              <a href={collection.translation.url} target="_blank" rel="noreferrer">
                {collection.translation.title}
              </a>
              , {collection.translation.license}. {t.translation.about} {t.translation.workingAbout}
            </>
          )}
        </p>
      )}
    </footer>
  );
}
