import { prepaintScript, type PrepaintData } from "@/lib/sky/prepaint";

/** The pre-paint sky (lib/sky/prepaint.ts) as an inline script. Server only: place it after the elements it fixes, before they can paint. */
export default function PrepaintScript(props: Pick<PrepaintData, "scenery" | "cities">) {
  return <script dangerouslySetInnerHTML={{ __html: prepaintScript(props) }} />;
}
