import getSupabaseClient from "@/config/supabase";
import { getSoundboardMetadata, type SoundboardSound } from "@/lib/sfx";

const MEDIA_BUCKET = "media";
const PAGE_SIZE = 100;

function getPublicObjectUrl(path: string): string {
  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
  if (!supabaseUrl) throw new Error("Missing Supabase URL configuration");

  const encodedPath = path
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/");
  return `${supabaseUrl.replace(/\/+$/, "")}/storage/v1/object/public/${MEDIA_BUCKET}/${encodedPath}`;
}

export async function getSoundCatalog(): Promise<SoundboardSound[]> {
  const client = await getSupabaseClient();
  const sounds: SoundboardSound[] = [];
  const visitedFolders = new Set<string>();

  const visitFolder = async (folder: string): Promise<void> => {
    if (visitedFolders.has(folder)) return;
    visitedFolders.add(folder);

    let offset = 0;
    while (true) {
      const { data, error } = await client.storage.from(MEDIA_BUCKET).list(folder, {
        limit: PAGE_SIZE,
        offset,
        sortBy: { column: "name", order: "asc" },
      });

      if (error) {
        throw new Error(`Unable to list media bucket: ${error.message}`);
      }

      const entries = data ?? [];
      for (const entry of entries) {
        const path = folder ? `${folder}/${entry.name}` : entry.name;
        if (entry.id === null) {
          await visitFolder(path);
        } else if (/\.(?:mpeg|mp3|wav|ogg|oga|m4a|aac|mp4|webm|ogv|mov|m4v)$/i.test(entry.name)) {
          const kind = /\.(?:mp4|webm|ogv|mov|m4v)$/i.test(entry.name) ? "video" : "audio";
          sounds.push({
            id: path,
            ...getSoundboardMetadata(path),
            url: getPublicObjectUrl(path),
            kind,
          });
        }
      }

      if (entries.length < PAGE_SIZE) break;
      offset += entries.length;
    }
  };

  await visitFolder("");
  return sounds.sort((a, b) => a.name.localeCompare(b.name));
}
