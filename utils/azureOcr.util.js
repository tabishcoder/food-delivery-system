// import {
//   DocumentAnalysisClient,
//   AzureKeyCredential,
// } from "@azure/ai-form-recognizer";

// // Safety check (won’t crash app)
// if (!process.env.AZURE_ENDPOINT || !process.env.AZURE_KEY) {
//   console.error("❌ Azure OCR ENV variables missing");
// }

// const client = new DocumentAnalysisClient(
//   process.env.AZURE_ENDPOINT,
//   new AzureKeyCredential(process.env.AZURE_KEY)
// );

// export const extractFromImage = async (buffer) => {
//   try {
//     const poller = await client.beginAnalyzeDocument(
//       "prebuilt-document",
//       buffer
//     );

//     const result = await poller.pollUntilDone();

//     const extracted = {};
//     let confidenceSum = 0;
//     let count = 0;

//     result.keyValuePairs?.forEach((kv) => {
//       if (kv.key?.content && kv.value?.content) {
//         extracted[kv.key.content] = kv.value.content;
//         if (kv.confidence !== undefined) {
//           confidenceSum += kv.confidence;
//           count++;
//         }
//       }
//     });

//     return {
//       extractedData: extracted,
//       confidence: count ? confidenceSum / count : null,
//     };
//   } catch (err) {
//     console.error("❌ Azure OCR Error:", err.message);
//     throw err;
//   }
// };
