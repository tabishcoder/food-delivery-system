import fs from "fs";
import {
  DocumentAnalysisClient,
  AzureKeyCredential,
} from "@azure/ai-form-recognizer";

const client = new DocumentAnalysisClient(
  process.env.AZURE_ENDPOINT,
  new AzureKeyCredential(process.env.AZURE_KEY)
);

export const extractFromImage = async (filePath) => {
  const poller = await client.beginAnalyzeDocument(
    "prebuilt-document",
    fs.readFileSync(filePath)
  );

  const result = await poller.pollUntilDone();

  const extracted = {};
  let confidenceSum = 0;
  let count = 0;

  result.keyValuePairs?.forEach((kv) => {
    if (kv.key?.content && kv.value?.content) {
      extracted[kv.key.content] = kv.value.content;
      if (kv.confidence) {
        confidenceSum += kv.confidence;
        count++;
      }
    }
  });

  return {
    extractedData: extracted,
    confidence: count ? confidenceSum / count : null,
  };
};
