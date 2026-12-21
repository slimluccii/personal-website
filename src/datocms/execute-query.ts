import { executeQuery as libExecuteQuery, type TypedDocumentNode } from "@datocms/cda-client";
import { DATOCMS_TOKEN } from "astro:env/server";
import { localizeAssetUrls } from "./assets";

export async function executeQuery<Result, Variables>(
  query: TypedDocumentNode<Result, Variables>,
  variables?: Variables,
) {
  const result = await libExecuteQuery<Result, Variables>(query, {
    token: DATOCMS_TOKEN,
    variables,
  });
  return localizeAssetUrls(result);
}
