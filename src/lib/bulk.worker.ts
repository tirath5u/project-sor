import { runFile, template, FileIssue } from "./bulk";

self.onmessage = async ({ data }: { data: File | null }) => {
  try {
    if (!data) {
      self.postMessage({ csv: template() });
      return;
    }
    if (data.size > 32 * 1024 * 1024) throw new FileIssue("File exceeds 32 MB.");
    const result = runFile(await data.arrayBuffer(), /\.xlsx$/i.test(data.name), (done, total) =>
      self.postMessage({ done, total }),
    );
    self.postMessage(result);
  } catch (e) {
    self.postMessage({
      error:
        e instanceof FileIssue
          ? e.message
          : "Unable to read this file. Use the CSV template or a single Excel worksheet.",
    });
  }
};
