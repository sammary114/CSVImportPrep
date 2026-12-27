import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { useLoaderData, useFetcher } from "react-router";
import {
  Page,
  Layout,
  Card,
  BlockStack,
  InlineStack,
  InlineGrid,
  Box,
  Divider,
  Text,
  Badge,
  Banner,
  Button,
  ButtonGroup,
  DropZone,
  ProgressBar,
  Tabs,
  Select,
  TextField,
  Checkbox,
  IndexTable,
  DataTable,
  Pagination,
  Modal,
  Spinner,
  EmptyState,
  Tag,
  RangeSlider,
} from "@shopify/polaris";
import { useAppBridge } from "@shopify/app-bridge-react";
import { authenticate } from "../shopify.server";

const APP_METAFIELD_NAMESPACE = "$app";
const APP_CONFIG_KEY = "csv_prep_config";
const SPEC_METAFIELD_KEY = "spec_matrix";

const DEFAULT_CONFIG = {
  language: "en",
  maxChunkMb: 14,
  defaultStatus: "DRAFT",
  upgradeHttpImages: true,
  autoGenerateHandles: true,
  normalizePrices: true,
  normalizeBooleans: true,
  fixOptionNames: true,
  dedupeSkus: false,
  stripInvisibleChars: true,
  includeUtf8Bom: false,
  presets: [],
  recentImports: [],
};

const SHOPIFY_FIELDS = [
  { value: "__IGNORE__", labelEn: "Ignore column", labelZh: "忽略此列" },
  { value: "__SPEC__", labelEn: "Spec Attribute (Storefront Matrix)", labelZh: "商品规格属性（前台规格表）" },
  { value: "Handle", labelEn: "Handle (Product URL slug)", labelZh: "Handle（商品唯一标识）" },
  { value: "Title", labelEn: "Title", labelZh: "Title（商品标题）" },
  { value: "Body (HTML)", labelEn: "Body (HTML)", labelZh: "Body (HTML)（商品详情描述）" },
  { value: "Vendor", labelEn: "Vendor", labelZh: "Vendor（品牌 / 供应商）" },
  { value: "Product Category", labelEn: "Product Category", labelZh: "Product Category（商品类目）" },
  { value: "Type", labelEn: "Type", labelZh: "Type（商品类型）" },
  { value: "Tags", labelEn: "Tags", labelZh: "Tags（标签）" },
  { value: "Published", labelEn: "Published", labelZh: "Published（是否上架）" },
  { value: "Option1 Name", labelEn: "Option1 Name", labelZh: "Option1 Name（规格1名称）" },
  { value: "Option1 Value", labelEn: "Option1 Value", labelZh: "Option1 Value（规格1值）" },
  { value: "Option2 Name", labelEn: "Option2 Name", labelZh: "Option2 Name（规格2名称）" },
  { value: "Option2 Value", labelEn: "Option2 Value", labelZh: "Option2 Value（规格2值）" },
  { value: "Option3 Name", labelEn: "Option3 Name", labelZh: "Option3 Name（规格3名称）" },
  { value: "Option3 Value", labelEn: "Option3 Value", labelZh: "Option3 Value（规格3值）" },
  { value: "Variant SKU", labelEn: "Variant SKU", labelZh: "Variant SKU（变体货号）" },
  { value: "Variant Grams", labelEn: "Variant Grams", labelZh: "Variant Grams（重量/克）" },
  { value: "Variant Weight Unit", labelEn: "Variant Weight Unit", labelZh: "Variant Weight Unit（重量单位）" },
  { value: "Variant Inventory Qty", labelEn: "Variant Inventory Qty", labelZh: "Variant Inventory Qty（库存数量）" },
  { value: "Variant Inventory Policy", labelEn: "Variant Inventory Policy", labelZh: "Variant Inventory Policy（超卖策略）" },
  { value: "Variant Fulfillment Service", labelEn: "Variant Fulfillment Service", labelZh: "Variant Fulfillment Service（发货服务）" },
  { value: "Variant Price", labelEn: "Variant Price", labelZh: "Variant Price（售价）" },
  { value: "Variant Compare At Price", labelEn: "Variant Compare At Price", labelZh: "Variant Compare At Price（划线原价）" },
  { value: "Variant Requires Shipping", labelEn: "Variant Requires Shipping", labelZh: "Variant Requires Shipping（需要物流）" },
  { value: "Variant Taxable", labelEn: "Variant Taxable", labelZh: "Variant Taxable（是否含税）" },
  { value: "Variant Barcode", labelEn: "Variant Barcode", labelZh: "Variant Barcode（条形码/GTIN）" },
  { value: "Image Src", labelEn: "Image Src", labelZh: "Image Src（主图/图库链接）" },
  { value: "Image Position", labelEn: "Image Position", labelZh: "Image Position（图片顺序）" },
  { value: "Image Alt Text", labelEn: "Image Alt Text", labelZh: "Image Alt Text（图片Alt文本）" },
  { value: "Variant Image", labelEn: "Variant Image", labelZh: "Variant Image（变体图片）" },
  { value: "Cost per item", labelEn: "Cost per item", labelZh: "Cost per item（采购成本）" },
  { value: "SEO Title", labelEn: "SEO Title", labelZh: "SEO Title（SEO 标题）" },
  { value: "SEO Description", labelEn: "SEO Description", labelZh: "SEO Description（SEO 描述）" },
  { value: "Status", labelEn: "Status", labelZh: "Status（发布状态）" },
];

const I18N = {
  en: {
    pageTitle: "CatalogCSV Prep & Validator",
    pageSubtitle: "Stream-parse, auto-repair, validate, split under 15 MB, and bulk-import massive product CSVs",
    themeEditorBtn: "Open Theme Editor",
    saveDefaultsBtn: "Save Defaults",
    savingBtn: "Saving...",
    statRows: "Total Rows",
    statProducts: "Product Handles",
    statCritical: "Critical Errors",
    statWarnings: "Warnings",
    statAutoFixable: "Auto-Fixable",
    statStoreCatalog: "Store Products",
    tabUpload: "1. Upload & Map",
    tabValidate: "2. Validate & Auto-Fix",
    tabPreview: "3. Data Preview",
    tabExport: "4. Split Export & Bulk Import",
    tabHistory: "5. Rules & History",
    uploadHeading: "Drop your large CSV / TSV / supplier catalog file",
    uploadHint: "Runs locally in a streaming Web Worker (100 MB+ / 100k+ rows without server upload limits).",
    dropTitle: "Add CSV file",
    dropSub: "Supports UTF-8, UTF-8 BOM, UTF-16, GBK / GB18030, Windows-1252",
    loadSampleBtn: "Load Sample Dirty CSV",
    generateStressBtn: "Generate 25,000-Row Stress CSV",
    encodingLabel: "Detected Encoding",
    delimiterLabel: "Detected Delimiter",
    reSniffBtn: "Re-detect & Apply",
    mappingHeading: "Smart Column Mapping",
    mappingHelp: "Fuzzy-matched to Shopify Product CSV schema. Map supplier attributes to 'Spec Attribute' to show them in the storefront Product Spec & Compliance block.",
    applyPresetLabel: "Load Saved Mapping Preset",
    presetNameLabel: "Save Current Mapping as Preset",
    savePresetBtn: "Save Preset",
    runAnalysisBtn: "Run Streaming Validation",
    recheckBtn: "Re-run Validation",
    autoFixAllBtn: "Auto-Fix All Safe Issues",
    resetFixesBtn: "Revert Auto-Fixes",
    preflightBtn: "Check Store Handle & SKU Conflicts",
    preflightRunning: "Checking store catalog...",
    exportChunksBtn: "Generate 15 MB-Safe CSV Chunks",
    exportErrorsBtn: "Download Issue Report CSV",
    startBulkBtn: "Direct Import to Shopify",
    cancelBulkBtn: "Cancel Import",
    specDefBtn: "Register Storefront Spec Field",
    specDefReady: "Storefront Spec Metafield Ready",
    specDefMissing: "Storefront Spec Metafield Not Registered",
    noFileTitle: "Upload a catalog CSV or load the built-in dirty sample",
    noFileDesc: "Test encoding repair, fuzzy header mapping, variant validation, 15 MB Handle-safe splitting, and direct Shopify Bulk API import in seconds.",
    issuesHeading: "Validation Findings",
    allSeverity: "All Severities",
    criticalOnly: "Critical Only",
    warningsOnly: "Warnings Only",
    fixableOnly: "Auto-Fixable Only",
    storeConflictsOnly: "Store Conflicts Only",
    editRowAction: "Fix Row",
    modalFixTitle: "Inline Row Repair",
    modalSaveFix: "Apply Row Fix",
    modalCancel: "Cancel",
    bulkConfirmTitle: "Start Direct Shopify Catalog Import",
    bulkConfirmDesc: "Creates or updates products by Handle using Bulk Operations (for large catalogs when enabled in Dev Dashboard) or automatic paced GraphQL productSet batches (no Bulk permission required). Existing products on matching handles sync mapped fields, variants, images, and storefront spec attributes.",
    bulkConfirmBtn: "Confirm & Start Import",
    skipInvalidLabel: "Skip product groups that still have unfixable critical errors",
    excludeInvalidExportLabel: "Exclude rows with remaining critical errors from exported CSVs",
  },
  zh: {
    pageTitle: "CatalogCSV 大体积 CSV 智能预处理与校验器",
    pageSubtitle: "浏览器流式分块解析、智能映射与一键修复、按 15MB 边界无损分片，并支持 Shopify Bulk API 直导入",
    themeEditorBtn: "前往主题编辑器启用前台组件",
    saveDefaultsBtn: "保存默认规则",
    savingBtn: "保存中...",
    statRows: "总行数",
    statProducts: "商品 Handle 数",
    statCritical: "严重错误",
    statWarnings: "警告提示",
    statAutoFixable: "可一键修复",
    statStoreCatalog: "店铺现有商品数",
    tabUpload: "1. 上传与表头映射",
    tabValidate: "2. 校验与一键修复",
    tabPreview: "3. 清洗结果预览",
    tabExport: "4. 分片导出与直导入",
    tabHistory: "5. 规则与导入历史",
    uploadHeading: "拖拽或选择大体积 CSV / TSV / 供货商表格",
    uploadHint: "基于 Web Worker 浏览器流式分块引擎处理（轻松应对 100MB+ / 十万行级文件，不卡界面且不占服务端内存）。",
    dropTitle: "选择 CSV 文件",
    dropSub: "自动识别 UTF-8、UTF-8 BOM、UTF-16、GBK/GB18030、Windows-1252 编码",
    loadSampleBtn: "加载脏数据测试样例",
    generateStressBtn: "生成 25,000 行压测 CSV",
    encodingLabel: "文件编码",
    delimiterLabel: "分隔符",
    reSniffBtn: "重新识别编码与表头",
    mappingHeading: "智能表头映射",
    mappingHelp: "已自动模糊匹配 Shopify 商品字段；将材质/尺寸/认证等供货商字段设为「商品规格属性」即可同步到前台商品规格表 Block。",
    applyPresetLabel: "套用已保存映射模板",
    presetNameLabel: "将当前映射存为模板",
    savePresetBtn: "保存模板",
    runAnalysisBtn: "开始流式全量校验",
    recheckBtn: "重新校验",
    autoFixAllBtn: "一键修复所有安全项",
    resetFixesBtn: "还原自动修复",
    preflightBtn: "连接店铺实时查重（Handle/SKU）",
    preflightRunning: "正在比对店铺商品库...",
    exportChunksBtn: "按 15MB 边界无损分片导出",
    exportErrorsBtn: "下载完整校验错误报告 CSV",
    startBulkBtn: "一键直导入 Shopify",
    cancelBulkBtn: "取消导入任务",
    specDefBtn: "初始化前台规格表元字段",
    specDefReady: "前台规格元字段已就绪",
    specDefMissing: "前台规格元字段尚未注册",
    noFileTitle: "上传商品 CSV 或一键加载内置脏数据样例",
    noFileDesc: "立即体验编码修复、表头模糊匹配、变体结构校验、15MB 按商品边界分片及 Shopify Bulk API 批量导入。",
    issuesHeading: "校验问题清单",
    allSeverity: "全部级别",
    criticalOnly: "仅看严重错误",
    warningsOnly: "仅看警告",
    fixableOnly: "仅看可自动修复",
    storeConflictsOnly: "仅看店铺冲突",
    editRowAction: "单行修复",
    modalFixTitle: "单行人工修复",
    modalSaveFix: "应用修复",
    modalCancel: "取消",
    bulkConfirmTitle: "确认启动直导入 Shopify",
    bulkConfirmDesc: "按 Handle 创建或更新商品：大批量优先尝试 Shopify Bulk Operations，若 Dev Dashboard 未启用 Bulk Mutation 权限或小批量导入（≤25 个商品），将自动无缝切换为限速直连 productSet 批量导入，并同步已映射的前台规格表数据。",
    bulkConfirmBtn: "确认启动直导入",
    skipInvalidLabel: "自动跳过仍存在不可修复严重错误的商品组",
    excludeInvalidExportLabel: "导出 CSV 时剔除仍存在严重错误的行",
  },
};

function sanitizeSearchValue(val) {
  return String(val || "")
    .replace(/\\/g, "")
    .replace(/["'\r\n]/g, " ")
    .trim();
}

function parseSavedConfig(rawValue) {
  if (!rawValue) return { ...DEFAULT_CONFIG };
  try {
    const parsed = JSON.parse(rawValue);
    return {
      ...DEFAULT_CONFIG,
      ...parsed,
      presets: Array.isArray(parsed.presets) ? parsed.presets : [],
      recentImports: Array.isArray(parsed.recentImports) ? parsed.recentImports : [],
    };
  } catch {
    return { ...DEFAULT_CONFIG };
  }
}

function extractGraphqlErrorMessage(err) {
  if (!err) return "Unexpected Shopify API error.";
  const bodyErrors = err?.body?.errors || err?.response?.body?.errors;
  if (Array.isArray(bodyErrors) && bodyErrors.length > 0) {
    return bodyErrors
      .map((e) => e?.message)
      .filter(Boolean)
      .join("; ");
  }
  return err instanceof Error ? err.message : String(err);
}

function isBulkAccessDenied(msg) {
  const lower = String(msg || "").toLowerCase();
  return (
    lower.includes("access denied") ||
    lower.includes("bulkoperationrunmutation") ||
    lower.includes("not enabled") ||
    lower.includes("bulk_operation")
  );
}

async function recordImportHistory(admin, entry) {
  try {
    const cfgRes = await admin.graphql(`
      #graphql
      query ReadCurrentCfg {
        currentAppInstallation {
          id
          metafield(namespace: "$app", key: "csv_prep_config") {
            value
          }
        }
      }
    `);
    const cfgJson = await cfgRes.json();
    const ownerId = cfgJson?.data?.currentAppInstallation?.id;
    if (!ownerId) return null;
    const currentCfg = parseSavedConfig(cfgJson?.data?.currentAppInstallation?.metafield?.value);
    const nextHistory = [
      entry,
      ...currentCfg.recentImports.filter((item) => item.id !== entry.id),
    ].slice(0, 15);
    const updatedConfig = { ...currentCfg, recentImports: nextHistory };
    await saveAppConfig(admin, ownerId, updatedConfig);
    return updatedConfig;
  } catch (histErr) {
    console.error("Failed to log import history:", histErr);
    return null;
  }
}

async function ensureSpecMetafieldDefinition(admin) {
  const checkRes = await admin.graphql(`
    #graphql
    query CheckSpecMatrixDef {
      metafieldDefinitions(ownerType: PRODUCT, namespace: "$app", first: 20) {
        nodes {
          id
          key
          access {
            storefront
          }
        }
      }
    }
  `);
  const checkJson = await checkRes.json();
  const defs = checkJson?.data?.metafieldDefinitions?.nodes || [];
  const existing = defs.find((d) => d.key === SPEC_METAFIELD_KEY);
  if (existing) {
    return { ok: true, id: existing.id, alreadyExisted: true };
  }

  const createRes = await admin.graphql(
    `
    #graphql
    mutation CreateSpecDefinition($definition: MetafieldDefinitionInput!) {
      metafieldDefinitionCreate(definition: $definition) {
        createdDefinition {
          id
          namespace
          key
        }
        userErrors {
          field
          message
          code
        }
      }
    }
  `,
    {
      variables: {
        definition: {
          name: "Product Spec & Compliance Matrix",
          description: "Structured product attributes imported via CatalogCSV Prep",
          namespace: APP_METAFIELD_NAMESPACE,
          key: SPEC_METAFIELD_KEY,
          ownerType: "PRODUCT",
          type: "json",
          access: {
            admin: "MERCHANT_READ_WRITE",
            storefront: "PUBLIC_READ",
          },
        },
      },
    }
  );
  const createJson = await createRes.json();
  const userErrors = createJson?.data?.metafieldDefinitionCreate?.userErrors || [];
  if (userErrors.length > 0) {
    const taken = userErrors.some((e) => e.code === "TAKEN");
    if (taken) {
      return { ok: true, alreadyExisted: true };
    }
    return { ok: false, error: userErrors[0].message };
  }
  return {
    ok: true,
    id: createJson?.data?.metafieldDefinitionCreate?.createdDefinition?.id || null,
  };
}

async function saveAppConfig(admin, ownerId, configObj) {
  const mutationRes = await admin.graphql(
    `
    #graphql
    mutation SaveAppConfig($metafields: [MetafieldsSetInput!]!) {
      metafieldsSet(metafields: $metafields) {
        metafields {
          id
          key
        }
        userErrors {
          field
          message
        }
      }
    }
  `,
    {
      variables: {
        metafields: [
          {
            ownerId,
            namespace: APP_METAFIELD_NAMESPACE,
            key: APP_CONFIG_KEY,
            type: "json",
            value: JSON.stringify(configObj),
          },
        ],
      },
    }
  );
  const json = await mutationRes.json();
  const errors = json?.data?.metafieldsSet?.userErrors || [];
  if (errors.length > 0) {
    return { ok: false, error: errors[0].message };
  }
  return { ok: true };
}

export const loader = async ({ request }) => {
  const { admin, session } = await authenticate.admin(request);

  let appInstallationId = null;
  let config = { ...DEFAULT_CONFIG };
  let shopName = session.shop;
  let currencyCode = "USD";
  let productsCount = 0;
  let hasSpecDefinition = false;

  try {
    const res = await admin.graphql(`
      #graphql
      query LoaderData {
        currentAppInstallation {
          id
          metafield(namespace: "$app", key: "csv_prep_config") {
            value
          }
        }
        shop {
          name
          myshopifyDomain
          currencyCode
        }
        productsCount {
          count
        }
        metafieldDefinitions(ownerType: PRODUCT, namespace: "$app", first: 20) {
          nodes {
            id
            key
            access {
              storefront
            }
          }
        }
      }
    `);
    const data = await res.json();
    appInstallationId = data?.data?.currentAppInstallation?.id || null;
    config = parseSavedConfig(data?.data?.currentAppInstallation?.metafield?.value);
    shopName = data?.data?.shop?.name || session.shop;
    currencyCode = data?.data?.shop?.currencyCode || "USD";
    productsCount = data?.data?.productsCount?.count ?? 0;
    const defs = data?.data?.metafieldDefinitions?.nodes || [];
    hasSpecDefinition = defs.some((d) => d.key === SPEC_METAFIELD_KEY);
  } catch (error) {
    console.error("Failed to load CSV Prep state:", error);
  }

  return {
    shop: session.shop,
    shopName,
    currencyCode,
    productsCount,
    appInstallationId,
    config,
    hasSpecDefinition,
  };
};

export const action = async ({ request }) => {
  const { admin } = await authenticate.admin(request);
  const formData = await request.formData();
  const intent = String(formData.get("intent") || "");

  try {
    if (intent === "save_config") {
      const rawConfig = String(formData.get("config") || "{}");
      const parsed = parseSavedConfig(rawConfig);
      let ownerId = String(formData.get("appInstallationId") || "");
      if (!ownerId) {
        const idRes = await admin.graphql(`
          #graphql
          query GetAppInstId {
            currentAppInstallation {
              id
            }
          }
        `);
        const idJson = await idRes.json();
        ownerId = idJson?.data?.currentAppInstallation?.id || "";
      }
      if (!ownerId) {
        return { intent, ok: false, error: "Could not resolve currentAppInstallation ID." };
      }
      const saved = await saveAppConfig(admin, ownerId, parsed);
      return { intent, ...saved, config: parsed };
    }

    if (intent === "ensure_spec_definition") {
      const result = await ensureSpecMetafieldDefinition(admin);
      return { intent, ...result };
    }

    if (intent === "preflight_check") {
      const handles = JSON.parse(String(formData.get("handles") || "[]"))
        .map(sanitizeSearchValue)
        .filter(Boolean)
        .slice(0, 40);
      const skus = JSON.parse(String(formData.get("skus") || "[]"))
        .map(sanitizeSearchValue)
        .filter(Boolean)
        .slice(0, 40);

      if (handles.length === 0 && skus.length === 0) {
        return { intent, ok: true, existingHandles: [], existingSkus: [] };
      }

      const handleQuery =
        handles.length > 0
          ? handles.map((h) => `handle:"${h}"`).join(" OR ")
          : "handle:__never_match_handle__";
      const skuQuery =
        skus.length > 0
          ? skus.map((s) => `sku:"${s}"`).join(" OR ")
          : "sku:__never_match_sku__";

      const lookupRes = await admin.graphql(
        `
        #graphql
        query PreflightLookup($handleQuery: String!, $skuQuery: String!) {
          products(first: 100, query: $handleQuery) {
            nodes {
              id
              handle
              title
              status
              variantsCount {
                count
              }
            }
          }
          productVariants(first: 100, query: $skuQuery) {
            nodes {
              id
              sku
              product {
                id
                handle
                title
              }
            }
          }
        }
      `,
        {
          variables: { handleQuery, skuQuery },
        }
      );

      const lookupJson = await lookupRes.json();
      if (lookupJson.errors?.length) {
        return { intent, ok: false, error: lookupJson.errors[0].message };
      }

      const existingHandles = (lookupJson?.data?.products?.nodes || []).map((p) => ({
        id: p.id,
        handle: p.handle,
        title: p.title,
        status: p.status,
        variantsCount: p.variantsCount?.count ?? 0,
      }));

      const existingSkus = (lookupJson?.data?.productVariants?.nodes || [])
        .filter((v) => v.sku)
        .map((v) => ({
          id: v.id,
          sku: v.sku,
          handle: v.product?.handle || "",
          title: v.product?.title || "",
        }));

      return { intent, ok: true, existingHandles, existingSkus };
    }

    if (intent === "start_bulk_import") {
      const jsonl = String(formData.get("jsonl") || "");
      const hasSpecs = formData.get("hasSpecs") === "true";
      const batchIndex = Number(formData.get("batchIndex") || 0);
      const batchCount = Number(formData.get("batchCount") || 1);
      const productCount = Number(formData.get("productCount") || 0);
      const fileName = String(formData.get("fileName") || "catalog.csv");

      if (!jsonl.trim()) {
        return { intent, ok: false, error: "Bulk import payload is empty." };
      }

      if (hasSpecs) {
        const defRes = await ensureSpecMetafieldDefinition(admin);
        if (!defRes.ok) {
          return { intent, ok: false, error: `Metafield definition setup failed: ${defRes.error}` };
        }
      }

      const stagedRes = await admin.graphql(
        `
        #graphql
        mutation CreateStagedUpload($input: [StagedUploadInput!]!) {
          stagedUploadsCreate(input: $input) {
            stagedTargets {
              url
              resourceUrl
              parameters {
                name
                value
              }
            }
            userErrors {
              field
              message
            }
          }
        }
      `,
        {
          variables: {
            input: [
              {
                resource: "BULK_MUTATION_VARIABLES",
                filename: `catalog_batch_${batchIndex + 1}.jsonl`,
                mimeType: "text/jsonl",
                httpMethod: "POST",
              },
            ],
          },
        }
      );

      const stagedJson = await stagedRes.json();
      const stagedErrors = stagedJson?.data?.stagedUploadsCreate?.userErrors || [];
      if (stagedErrors.length > 0) {
        return { intent, ok: false, error: stagedErrors[0].message };
      }

      const target = stagedJson?.data?.stagedUploadsCreate?.stagedTargets?.[0];
      if (!target?.url || !Array.isArray(target.parameters)) {
        return { intent, ok: false, error: "Shopify did not return a valid staged upload target." };
      }

      const uploadForm = new FormData();
      let stagedUploadPath = "";
      for (const param of target.parameters) {
        uploadForm.append(param.name, param.value);
        if (param.name === "key") {
          stagedUploadPath = param.value;
        }
      }
      uploadForm.append(
        "file",
        new Blob([jsonl], { type: "text/jsonl" }),
        `catalog_batch_${batchIndex + 1}.jsonl`
      );

      const uploadResp = await fetch(target.url, {
        method: "POST",
        body: uploadForm,
      });

      if (!uploadResp.ok) {
        const errText = await uploadResp.text().catch(() => "");
        return {
          intent,
          ok: false,
          error: `Staged JSONL upload failed (${uploadResp.status}): ${errText.slice(0, 200)}`,
        };
      }

      if (!stagedUploadPath) {
        return { intent, ok: false, error: "Staged upload key parameter missing." };
      }

      const productSetMutation = `
        mutation ProductSetBulk($identifier: ProductSetIdentifiers, $input: ProductSetInput!) {
          productSet(identifier: $identifier, input: $input) {
            product {
              id
              handle
              title
            }
            userErrors {
              field
              message
            }
          }
        }
      `;

      let bulkJson;
      try {
        const bulkRes = await admin.graphql(
          `
          #graphql
          mutation StartBulkMutation($mutation: String!, $stagedUploadPath: String!) {
            bulkOperationRunMutation(mutation: $mutation, stagedUploadPath: $stagedUploadPath) {
              bulkOperation {
                id
                status
                type
                url
              }
              userErrors {
                field
                message
                code
              }
            }
          }
        `,
          {
            variables: {
              mutation: productSetMutation,
              stagedUploadPath,
            },
          }
        );
        bulkJson = await bulkRes.json();
      } catch (bulkCallErr) {
        const msg = extractGraphqlErrorMessage(bulkCallErr);
        if (isBulkAccessDenied(msg)) {
          return {
            intent,
            ok: true,
            fallbackToDirect: true,
            fallbackReason: msg,
          };
        }
        return { intent, ok: false, error: msg };
      }

      if (Array.isArray(bulkJson?.errors) && bulkJson.errors.length > 0) {
        const msg = bulkJson.errors.map((e) => e.message).join("; ");
        if (isBulkAccessDenied(msg)) {
          return {
            intent,
            ok: true,
            fallbackToDirect: true,
            fallbackReason: msg,
          };
        }
        return { intent, ok: false, error: msg };
      }

      const bulkErrors = bulkJson?.data?.bulkOperationRunMutation?.userErrors || [];
      if (bulkErrors.length > 0) {
        const msg = bulkErrors[0].message;
        if (isBulkAccessDenied(msg) || bulkErrors[0].code === "ACCESS_DENIED") {
          return {
            intent,
            ok: true,
            fallbackToDirect: true,
            fallbackReason: msg,
          };
        }
        return { intent, ok: false, error: msg };
      }

      return {
        intent,
        ok: true,
        fallbackToDirect: false,
        bulkOperation: bulkJson?.data?.bulkOperationRunMutation?.bulkOperation || null,
        batchIndex,
        batchCount,
        productCount,
        fileName,
      };
    }

    if (intent === "run_direct_product_batch") {
      const items = JSON.parse(String(formData.get("items") || "[]"));
      const hasSpecs = formData.get("hasSpecs") === "true";
      const batchIndex = Number(formData.get("batchIndex") || 0);
      const batchCount = Number(formData.get("batchCount") || 1);
      const totalProducts = Number(formData.get("totalProducts") || items.length);
      const fileName = String(formData.get("fileName") || "catalog.csv");
      const accSucceeded = Number(formData.get("accSucceeded") || 0);
      const accFailed = Number(formData.get("accFailed") || 0);
      const isFinalBatch = formData.get("isFinalBatch") === "true";

      if (hasSpecs) {
        const defRes = await ensureSpecMetafieldDefinition(admin);
        if (!defRes.ok) {
          return { intent, ok: false, error: `Metafield definition setup failed: ${defRes.error}` };
        }
      }

      let batchSucceeded = 0;
      let batchFailed = 0;
      const batchErrors = [];
      let minAvailable = 1000;
      let restoreRate = 50;

      for (const item of items.slice(0, 5)) {
        const handle = item?.identifier?.handle || item?.input?.handle || "unknown";
        try {
          const res = await admin.graphql(
            `
            #graphql
            mutation ProductSetDirect($identifier: ProductSetIdentifiers, $input: ProductSetInput!) {
              productSet(identifier: $identifier, input: $input) {
                product {
                  id
                  handle
                  title
                }
                userErrors {
                  field
                  message
                }
              }
            }
          `,
            {
              variables: {
                identifier: item.identifier,
                input: item.input,
              },
            }
          );
          const json = await res.json();
          const throttle = json?.extensions?.cost?.throttleStatus;
          if (throttle) {
            if (typeof throttle.currentlyAvailable === "number") {
              minAvailable = Math.min(minAvailable, throttle.currentlyAvailable);
            }
            if (typeof throttle.restoreRate === "number" && throttle.restoreRate > 0) {
              restoreRate = throttle.restoreRate;
            }
          }

          if (Array.isArray(json?.errors) && json.errors.length > 0) {
            batchFailed += 1;
            if (batchErrors.length < 25) {
              batchErrors.push({
                handle,
                message: `${handle}: ${json.errors.map((e) => e.message).join("; ")}`,
              });
            }
            continue;
          }

          const uErrs = json?.data?.productSet?.userErrors || [];
          if (uErrs.length > 0) {
            batchFailed += 1;
            if (batchErrors.length < 25) {
              batchErrors.push({
                handle,
                message: `${handle}: ${uErrs.map((e) => e.message).join("; ")}`,
              });
            }
          } else {
            batchSucceeded += 1;
          }
        } catch (itemErr) {
          batchFailed += 1;
          if (batchErrors.length < 25) {
            batchErrors.push({
              handle,
              message: `${handle}: ${extractGraphqlErrorMessage(itemErr)}`,
            });
          }
        }
      }

      const recommendedDelayMs =
        minAvailable < 250 ? Math.min(3000, Math.ceil(((300 - minAvailable) / restoreRate) * 1000)) : 120;

      const nextAccSucceeded = accSucceeded + batchSucceeded;
      const nextAccFailed = accFailed + batchFailed;
      let updatedConfig = null;
      if (isFinalBatch) {
        const finalStatus =
          nextAccSucceeded === 0 && nextAccFailed > 0 ? "FAILED" : "COMPLETED";
        updatedConfig = await recordImportHistory(admin, {
          id: `direct-${Date.now()}`,
          fileName,
          batchLabel: `Direct (${batchCount} batches)`,
          status: finalStatus,
          productCount: totalProducts,
          objectCount: nextAccSucceeded + nextAccFailed,
          succeeded: nextAccSucceeded,
          failed: nextAccFailed,
          createdAt: new Date().toISOString(),
        });
      }

      return {
        intent,
        ok: true,
        batchIndex,
        batchCount,
        batchSucceeded,
        batchFailed,
        batchErrors,
        recommendedDelayMs,
        updatedConfig,
      };
    }

    if (intent === "poll_bulk_status") {
      const operationId = String(formData.get("operationId") || "");
      const fileName = String(formData.get("fileName") || "catalog.csv");
      const batchIndex = Number(formData.get("batchIndex") || 0);
      const batchCount = Number(formData.get("batchCount") || 1);
      const productCount = Number(formData.get("productCount") || 0);
      const recordHistory = formData.get("recordHistory") === "true";

      if (!operationId) {
        return { intent, ok: false, error: "Missing operationId." };
      }

      const pollRes = await admin.graphql(
        `
        #graphql
        query PollBulkNode($id: ID!) {
          node(id: $id) {
            ... on BulkOperation {
              id
              status
              errorCode
              objectCount
              rootObjectCount
              url
              partialDataUrl
            }
          }
        }
      `,
        { variables: { id: operationId } }
      );

      const pollJson = await pollRes.json();
      const op = pollJson?.data?.node;
      if (!op) {
        return { intent, ok: false, error: "Bulk operation could not be found." };
      }

      let resultSummary = null;
      const resultUrl = op.url || op.partialDataUrl;
      if (
        (op.status === "COMPLETED" || op.status === "FAILED" || op.status === "CANCELED") &&
        resultUrl
      ) {
        try {
          const resultResp = await fetch(resultUrl);
          if (resultResp.ok) {
            const text = await resultResp.text();
            const lines = text.split(/\r?\n/).filter(Boolean);
            let succeeded = 0;
            let failed = 0;
            const sampleErrors = [];
            for (const line of lines) {
              try {
                const parsed = JSON.parse(line);
                const ps = parsed?.data?.productSet;
                const uErrs = ps?.userErrors || parsed?.errors || [];
                if (Array.isArray(uErrs) && uErrs.length > 0) {
                  failed += 1;
                  if (sampleErrors.length < 25) {
                    sampleErrors.push({
                      lineNumber: parsed?.__lineNumber ?? null,
                      message: uErrs.map((e) => e.message).join("; "),
                    });
                  }
                } else if (ps?.product?.id) {
                  succeeded += 1;
                }
              } catch {
                // skip unparseable line
              }
            }
            resultSummary = { totalLines: lines.length, succeeded, failed, sampleErrors };
          }
        } catch (fetchErr) {
          console.error("Failed to fetch bulk result JSONL:", fetchErr);
        }
      }

      let updatedConfig = null;
      if (
        recordHistory &&
        (op.status === "COMPLETED" || op.status === "FAILED" || op.status === "CANCELED")
      ) {
        updatedConfig = await recordImportHistory(admin, {
          id: op.id,
          fileName,
          batchLabel: `${batchIndex + 1}/${batchCount}`,
          status: op.status,
          productCount,
          objectCount: Number(op.objectCount || 0),
          succeeded: resultSummary?.succeeded ?? 0,
          failed: resultSummary?.failed ?? 0,
          createdAt: new Date().toISOString(),
        });
      }

      return {
        intent,
        ok: true,
        bulkOperation: op,
        resultSummary,
        updatedConfig,
      };
    }

    if (intent === "cancel_bulk_operation") {
      const operationId = String(formData.get("operationId") || "");
      const cancelRes = await admin.graphql(
        `
        #graphql
        mutation CancelBulk($id: ID!) {
          bulkOperationCancel(id: $id) {
            bulkOperation {
              id
              status
            }
            userErrors {
              field
              message
            }
          }
        }
      `,
        { variables: { id: operationId } }
      );
      const cancelJson = await cancelRes.json();
      const errs = cancelJson?.data?.bulkOperationCancel?.userErrors || [];
      if (errs.length > 0) {
        return { intent, ok: false, error: errs[0].message };
      }
      return {
        intent,
        ok: true,
        bulkOperation: cancelJson?.data?.bulkOperationCancel?.bulkOperation || null,
      };
    }

    return { intent, ok: false, error: "Unsupported action intent." };
  } catch (error) {
    console.error("Action error:", error);
    return {
      intent,
      ok: false,
      error: extractGraphqlErrorMessage(error),
    };
  }
};

function createCsvEngine(postProgress) {
  const CHUNK_BYTES = 1024 * 1024;
  const SNIFF_BYTES = 262144;
  const PREVIEW_CAP = 5000;
  const ISSUE_CAP = 5000;

  const ALIASES = {
    Handle: ["handle", "slug", "url handle", "product handle", "spu", "spu_code", "商品handle", "链接别名", "产品handle"],
    Title: ["title", "product title", "name", "product name", "item name", "标题", "商品标题", "商品名称", "产品名称", "品名"],
    "Body (HTML)": ["body (html)", "body html", "body_html", "description", "product description", "body", "html", "描述", "商品描述", "详情", "产品详情"],
    Vendor: ["vendor", "brand", "manufacturer", "supplier", "品牌", "供应商", "厂商"],
    "Product Category": ["product category", "category", "google product category", "taxonomy", "类目", "商品类目", "分类"],
    Type: ["type", "product type", "item type", "product_type", "类型", "产品类型"],
    Tags: ["tags", "tag", "keywords", "标签", "关键词"],
    Published: ["published", "publish", "is published", "是否发布", "发布"],
    "Option1 Name": ["option1 name", "option 1 name", "规格1名称", "属性1名称", "规格名1"],
    "Option1 Value": ["option1 value", "option 1 value", "color", "colour", "规格1", "规格1值", "颜色", "款式"],
    "Option2 Name": ["option2 name", "option 2 name", "规格2名称", "属性2名称", "规格名2"],
    "Option2 Value": ["option2 value", "option 2 value", "size", "规格2", "规格2值", "尺码", "尺寸"],
    "Option3 Name": ["option3 name", "option 3 name", "规格3名称", "属性3名称", "规格名3"],
    "Option3 Value": ["option3 value", "option 3 value", "规格3", "规格3值"],
    "Variant SKU": ["variant sku", "sku", "sku code", "item sku", "merchant sku", "货号", "商家编码", "sku编码"],
    "Variant Grams": ["variant grams", "grams", "weight", "weight (g)", "weight_g", "重量", "克重"],
    "Variant Weight Unit": ["variant weight unit", "weight unit", "重量单位"],
    "Variant Inventory Qty": ["variant inventory qty", "inventory qty", "qty", "quantity", "stock", "inventory", "库存", "库存数量"],
    "Variant Inventory Policy": ["variant inventory policy", "inventory policy", "超卖策略"],
    "Variant Fulfillment Service": ["variant fulfillment service", "fulfillment service", "发货服务"],
    "Variant Price": ["variant price", "price", "sale price", "selling price", "售价", "价格", "零售价"],
    "Variant Compare At Price": ["variant compare at price", "compare at price", "msrp", "original price", "list price", "原价", "划线价", "市场价"],
    "Variant Requires Shipping": ["variant requires shipping", "requires shipping", "需要物流"],
    "Variant Taxable": ["variant taxable", "taxable", "含税"],
    "Variant Barcode": ["variant barcode", "barcode", "upc", "ean", "gtin", "isbn", "条形码", "条码"],
    "Image Src": ["image src", "image", "image url", "main image", "picture", "img", "主图", "图片", "图片链接"],
    "Image Position": ["image position", "图片排序"],
    "Image Alt Text": ["image alt text", "image alt", "alt text", "图片alt"],
    "Variant Image": ["variant image", "sku image", "变体图片", "sku图片"],
    "Cost per item": ["cost per item", "cost", "unit cost", "成本价", "采购价"],
    "SEO Title": ["seo title", "meta title", "seo标题"],
    "SEO Description": ["seo description", "meta description", "seo描述"],
    Status: ["status", "product status", "state", "状态", "商品状态"],
  };

  const SPEC_HINTS = ["material", "fabric", "origin", "country", "warranty", "certification", "voltage", "dimensions", "care", "spec", "材质", "成分", "产地", "质保", "认证", "规格参数", "注意事项"];

  function normalizeHeaderKey(h) {
    return String(h || "")
      .replace(/^\uFEFF/, "")
      .trim()
      .toLowerCase()
      .replace(/[_-]+/g, " ")
      .replace(/\s+/g, " ");
  }

  function autoMapHeader(rawHeader, usedTargets) {
    const norm = normalizeHeaderKey(rawHeader);
    if (!norm) {
      return { targetField: "__IGNORE__", specLabel: "", confidence: "unmapped" };
    }
    for (const [field, list] of Object.entries(ALIASES)) {
      if (list[0] === norm && !usedTargets.has(field)) {
        usedTargets.add(field);
        return { targetField: field, specLabel: "", confidence: "exact" };
      }
    }
    for (const [field, list] of Object.entries(ALIASES)) {
      if (list.includes(norm) && !usedTargets.has(field)) {
        usedTargets.add(field);
        return { targetField: field, specLabel: "", confidence: "fuzzy" };
      }
    }
    for (const hint of SPEC_HINTS) {
      if (norm.includes(hint)) {
        return { targetField: "__SPEC__", specLabel: String(rawHeader).trim(), confidence: "fuzzy" };
      }
    }
    return { targetField: "__IGNORE__", specLabel: "", confidence: "unmapped" };
  }

  function detectEncodingFromBytes(uint8) {
    if (uint8.length >= 3 && uint8[0] === 0xef && uint8[1] === 0xbb && uint8[2] === 0xbf) {
      return { encoding: "utf-8", hasBom: true, label: "UTF-8 (BOM)" };
    }
    if (uint8.length >= 2 && uint8[0] === 0xff && uint8[1] === 0xfe) {
      return { encoding: "utf-16le", hasBom: true, label: "UTF-16 LE" };
    }
    if (uint8.length >= 2 && uint8[0] === 0xfe && uint8[1] === 0xff) {
      return { encoding: "utf-16be", hasBom: true, label: "UTF-16 BE" };
    }
    try {
      new TextDecoder("utf-8", { fatal: true }).decode(uint8);
      return { encoding: "utf-8", hasBom: false, label: "UTF-8" };
    } catch {
      let gbkBad = 0;
      let winBad = 0;
      let cjkCount = 0;
      try {
        const gbkText = new TextDecoder("gb18030").decode(uint8);
        for (let i = 0; i < gbkText.length; i++) {
          const code = gbkText.charCodeAt(i);
          if (code === 0xfffd) gbkBad++;
          else if (code >= 0x4e00 && code <= 0x9fff) cjkCount++;
        }
      } catch {
        gbkBad = 999999;
      }
      try {
        const winText = new TextDecoder("windows-1252").decode(uint8);
        for (let i = 0; i < winText.length; i++) {
          if (winText.charCodeAt(i) === 0xfffd) winBad++;
        }
      } catch {
        winBad = 999999;
      }
      if (gbkBad <= winBad && (cjkCount > 0 || gbkBad === 0)) {
        return { encoding: "gb18030", hasBom: false, label: "GBK / GB18030" };
      }
      return { encoding: "windows-1252", hasBom: false, label: "Windows-1252" };
    }
  }

  function parseCsvTextSample(text, delimiter, maxRows) {
    const rows = [];
    let row = [];
    let field = "";
    let inQuotes = false;
    let i = 0;
    const len = text.length;
    if (len > 0 && text.charCodeAt(0) === 0xfeff) i = 1;

    while (i < len && rows.length < maxRows) {
      const ch = text[i];
      if (inQuotes) {
        if (ch === '"') {
          if (i + 1 < len && text[i + 1] === '"') {
            field += '"';
            i += 2;
            continue;
          }
          inQuotes = false;
          i++;
          continue;
        }
        field += ch;
        i++;
      } else {
        if (ch === '"' && field.length === 0) {
          inQuotes = true;
          i++;
        } else if (ch === delimiter) {
          row.push(field);
          field = "";
          i++;
        } else if (ch === "\r" || ch === "\n") {
          row.push(field);
          field = "";
          if (row.some((c) => c !== "")) rows.push(row);
          row = [];
          if (ch === "\r" && i + 1 < len && text[i + 1] === "\n") i += 2;
          else i++;
        } else {
          field += ch;
          i++;
        }
      }
    }
    if (rows.length < maxRows && (field.length > 0 || row.length > 0)) {
      row.push(field);
      if (row.some((c) => c !== "")) rows.push(row);
    }
    return rows;
  }

  function detectDelimiter(text) {
    const candidates = [",", ";", "\t", "|"];
    let bestDelim = ",";
    let bestScore = -1;
    for (const delim of candidates) {
      const rows = parseCsvTextSample(text, delim, 20);
      if (rows.length < 2) continue;
      const colCount = rows[0].length;
      if (colCount < 2) continue;
      let matching = 0;
      for (let r = 1; r < rows.length; r++) {
        if (rows[r].length === colCount) matching++;
      }
      const score = matching * 100 + colCount;
      if (score > bestScore) {
        bestScore = score;
        bestDelim = delim;
      }
    }
    return bestDelim;
  }

  function fnvHash(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0).toString(36).slice(0, 6);
  }

  function slugifyHandle(title, fallbackSeed) {
    const raw = String(title || "").trim().toLowerCase();
    const ascii = raw
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
    if (ascii.length >= 2) {
      const needsHash = raw.replace(/[a-z0-9\s\-_./]/g, "").length > 0;
      return needsHash ? `${ascii.slice(0, 50)}-${fnvHash(raw)}` : ascii.slice(0, 72);
    }
    const seed = raw || String(fallbackSeed || "item");
    return `product-${fnvHash(seed)}`;
  }

  function stripControlChars(str) {
    const raw = String(str ?? "").replace(/[\u200B-\u200D\uFEFF\u00A0]/g, (m) =>
      m === "\u00A0" ? " " : ""
    );
    let out = "";
    for (let i = 0; i < raw.length; i++) {
      const code = raw.charCodeAt(i);
      if (
        code === 0x09 ||
        code === 0x0a ||
        code === 0x0d ||
        (code >= 0x20 && code !== 0x7f)
      ) {
        out += raw[i];
      }
    }
    return out.trim();
  }

  function parseNumericPrice(val) {
    const s = String(val ?? "").trim();
    if (!s) return { ok: true, empty: true, clean: "" };
    const stripped = s
      .replace(/^(USD|EUR|GBP|CNY|RMB|CAD|AUD)\s*/i, "")
      .replace(/[$¥€£￥,\s]/g, "");
    if (!/^-?\d+(\.\d+)?$/.test(stripped)) {
      return { ok: false, empty: false, clean: s };
    }
    const num = Number(stripped);
    if (!Number.isFinite(num) || num < 0) {
      return { ok: false, empty: false, clean: s, negative: num < 0 };
    }
    return {
      ok: true,
      empty: false,
      clean: num.toFixed(2),
      changed: stripped !== s || Number(s).toFixed(2) !== num.toFixed(2),
      num,
    };
  }

  function normalizeWeightGrams(val) {
    const s = String(val ?? "").trim().toLowerCase();
    if (!s) return { ok: true, empty: true, clean: "" };
    const kgMatch = s.match(/^(\d+(?:\.\d+)?)\s*(kg|kgs|kilograms?)$/);
    if (kgMatch) {
      return { ok: true, empty: false, clean: String(Math.round(Number(kgMatch[1]) * 1000)), changed: true };
    }
    const gMatch = s.match(/^(\d+(?:\.\d+)?)\s*(g|gm|gms|grams?|克)?$/);
    if (gMatch) {
      const grams = Math.round(Number(gMatch[1]));
      return { ok: true, empty: false, clean: String(grams), changed: String(grams) !== String(val).trim() };
    }
    const lbMatch = s.match(/^(\d+(?:\.\d+)?)\s*(lb|lbs|pounds?)$/);
    if (lbMatch) {
      return { ok: true, empty: false, clean: String(Math.round(Number(lbMatch[1]) * 453.592)), changed: true };
    }
    const ozMatch = s.match(/^(\d+(?:\.\d+)?)\s*(oz|ounces?)$/);
    if (ozMatch) {
      return { ok: true, empty: false, clean: String(Math.round(Number(ozMatch[1]) * 28.3495)), changed: true };
    }
    return { ok: false, empty: false, clean: String(val).trim() };
  }

  function normalizeBooleanValue(val) {
    const s = String(val ?? "").trim().toLowerCase();
    if (!s) return { ok: true, empty: true, clean: "" };
    if (["true", "1", "yes", "y", "是", "开启", "on"].includes(s)) {
      return { ok: true, empty: false, clean: "TRUE", changed: String(val).trim() !== "TRUE" };
    }
    if (["false", "0", "no", "n", "否", "关闭", "off"].includes(s)) {
      return { ok: true, empty: false, clean: "FALSE", changed: String(val).trim() !== "FALSE" };
    }
    return { ok: false, empty: false, clean: String(val).trim() };
  }

  function normalizeStatusValue(val) {
    const s = String(val ?? "").trim().toLowerCase();
    if (!s) return { ok: true, empty: true, clean: "" };
    if (["active", "published", "enabled", "1", "上架", "在售"].includes(s)) {
      return { ok: true, empty: false, clean: "active", changed: s !== "active" || String(val).trim() !== "active" };
    }
    if (["draft", "0", "unpublished", "草稿", "下架"].includes(s)) {
      return { ok: true, empty: false, clean: "draft", changed: String(val).trim() !== "draft" };
    }
    if (["archived", "archive", "归档"].includes(s)) {
      return { ok: true, empty: false, clean: "archived", changed: String(val).trim() !== "archived" };
    }
    return { ok: false, empty: false, clean: String(val).trim() };
  }

  function normalizeImageUrl(val) {
    const s = String(val ?? "").trim();
    if (!s) return { ok: true, empty: true, clean: "" };
    if (/^[a-zA-Z]:\\|^\/[^/]/.test(s)) {
      return { ok: false, empty: false, clean: s, fixable: false };
    }
    let candidate = s;
    let fixable = false;
    if (candidate.startsWith("//")) {
      candidate = `https:${candidate}`;
      fixable = true;
    } else if (candidate.startsWith("http://")) {
      candidate = candidate.replace(/^http:\/\//i, "https://");
      fixable = true;
    } else if (!/^https:\/\//i.test(candidate) && /^[a-z0-9.-]+\.[a-z]{2,}\//i.test(candidate)) {
      candidate = `https://${candidate}`;
      fixable = true;
    }
    if (/\s/.test(candidate)) {
      candidate = candidate.replace(/\s+/g, "%20");
      fixable = true;
    }
    try {
      const parsed = new URL(candidate);
      if (parsed.protocol !== "https:") {
        return { ok: false, empty: false, clean: s, fixable: false };
      }
      return {
        ok: true,
        empty: false,
        clean: parsed.toString(),
        changed: parsed.toString() !== s,
        fixable,
      };
    } catch {
      return { ok: false, empty: false, clean: s, fixable: false };
    }
  }

  function csvEscape(value) {
    const s = String(value ?? "");
    if (/[",\r\n]/.test(s)) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  }

  async function streamCsvRecords(file, encoding, delimiter, onRecord, onProgress) {
    const decoder = new TextDecoder(encoding || "utf-8");
    let offset = 0;
    let row = [];
    let field = "";
    let inQuotes = false;
    let pendingCr = false;
    let pendingQuoteInQuotes = false;
    let rowNumber = 0;
    let isFirstChar = true;
    let lastProgressAt = 0;

    while (offset < file.size) {
      const end = Math.min(offset + CHUNK_BYTES, file.size);
      const buf = await file.slice(offset, end).arrayBuffer();
      const text = decoder.decode(new Uint8Array(buf), { stream: end < file.size });
      let i = 0;
      const len = text.length;

      if (isFirstChar && len > 0 && text.charCodeAt(0) === 0xfeff) {
        i = 1;
      }
      isFirstChar = false;

      if (pendingQuoteInQuotes && len > 0) {
        pendingQuoteInQuotes = false;
        if (text[0] === '"') {
          field += '"';
          i = 1;
        } else {
          inQuotes = false;
        }
      }

      if (pendingCr) {
        pendingCr = false;
        if (i < len && text[i] === "\n") {
          i++;
        }
      }

      while (i < len) {
        const ch = text[i];
        if (inQuotes) {
          if (ch === '"') {
            if (i + 1 < len) {
              if (text[i + 1] === '"') {
                field += '"';
                i += 2;
                continue;
              }
              inQuotes = false;
              i++;
              continue;
            }
            if (end >= file.size) {
              inQuotes = false;
              i++;
              continue;
            }
            pendingQuoteInQuotes = true;
            i++;
            continue;
          }
          field += ch;
          i++;
        } else {
          if (ch === '"' && field.length === 0) {
            inQuotes = true;
            i++;
          } else if (ch === delimiter) {
            row.push(field);
            field = "";
            i++;
          } else if (ch === "\r" || ch === "\n") {
            row.push(field);
            field = "";
            if (row.some((cell) => cell !== "")) {
              rowNumber++;
              await onRecord(row, rowNumber, false);
            }
            row = [];
            if (ch === "\r") {
              if (i + 1 < len) {
                if (text[i + 1] === "\n") i += 2;
                else i++;
              } else {
                pendingCr = true;
                i++;
              }
            } else {
              i++;
            }
          } else {
            field += ch;
            i++;
          }
        }
      }

      offset = end;
      if (onProgress && (offset === file.size || offset - lastProgressAt >= CHUNK_BYTES * 2)) {
        lastProgressAt = offset;
        onProgress(Math.round((offset / file.size) * 100), rowNumber);
      }
    }

    const tail = decoder.decode();
    if (tail) field += tail;
    if (pendingQuoteInQuotes) {
      inQuotes = false;
      pendingQuoteInQuotes = false;
    }
    if (field.length > 0 || row.length > 0) {
      row.push(field);
      if (row.some((cell) => cell !== "")) {
        rowNumber++;
        await onRecord(row, rowNumber, inQuotes);
      }
    }
  }

  async function sniff(file, overrides) {
    const sampleSlice = await file.slice(0, Math.min(SNIFF_BYTES, file.size)).arrayBuffer();
    const bytes = new Uint8Array(sampleSlice);
    const detectedEnc = detectEncodingFromBytes(bytes);
    const encoding =
      overrides?.encoding && overrides.encoding !== "auto"
        ? overrides.encoding
        : detectedEnc.encoding;

    const decoder = new TextDecoder(encoding);
    const sampleText = decoder.decode(bytes);
    const detectedDelim = detectDelimiter(sampleText);
    const delimiter =
      overrides?.delimiter && overrides.delimiter !== "auto"
        ? overrides.delimiter
        : detectedDelim;

    const parsedSample = parseCsvTextSample(sampleText, delimiter, 9);
    const headers = parsedSample[0] || [];
    const sampleRows = parsedSample.slice(1, 7);

    const usedTargets = new Set();
    const columnMappings = headers.map((rawHeader, index) => {
      const auto = autoMapHeader(rawHeader, usedTargets);
      const samples = sampleRows
        .map((r) => (r[index] !== undefined ? String(r[index]).slice(0, 60) : ""))
        .filter(Boolean)
        .slice(0, 3);
      return {
        index,
        rawHeader: String(rawHeader || "").replace(/^\uFEFF/, ""),
        targetField: auto.targetField,
        specLabel: auto.specLabel,
        confidence: auto.confidence,
        samples,
      };
    });

    const lineSample = sampleText.slice(0, 65536).split(/\r?\n/).filter(Boolean);
    const avgBytesPerRow =
      lineSample.length > 1 ? Math.max(20, sampleText.slice(0, 65536).length / lineSample.length) : 180;
    const estimatedRows = Math.max(0, Math.round(file.size / avgBytesPerRow) - 1);

    return {
      encoding,
      encodingLabel: detectedEnc.label,
      hasBom: detectedEnc.hasBom,
      delimiter,
      headers,
      sampleRows,
      columnMappings,
      estimatedRows,
      fileSize: file.size,
      fileName: file.name,
    };
  }

  function mapAndTransformRow(rawCells, rowNumber, headerCount, columnMappings, rules, rowOverrides, applyFixes) {
    const mapped = {};
    const specs = [];
    let hadInvisibleChars = false;

    for (let c = 0; c < columnMappings.length; c++) {
      const map = columnMappings[c];
      if (!map || map.targetField === "__IGNORE__") continue;
      let val = rawCells[c] !== undefined ? String(rawCells[c]) : "";
      const cleaned = stripControlChars(val);
      if (cleaned !== val.trim() || /[\u200B-\u200D\uFEFF]/.test(val)) {
        hadInvisibleChars = true;
      }
      if (applyFixes && rules.stripInvisibleChars) {
        val = cleaned;
      } else {
        val = val.trim();
      }

      if (map.targetField === "__SPEC__") {
        if (val) {
          specs.push({
            label: map.specLabel || map.rawHeader || `Spec ${c + 1}`,
            value: val,
          });
        }
      } else if (!mapped[map.targetField]) {
        mapped[map.targetField] = val;
      }
    }

    const override = rowOverrides?.[rowNumber];
    if (override) {
      for (const [k, v] of Object.entries(override)) {
        mapped[k] = String(v ?? "").trim();
      }
    }

    const rowIssues = [];
    let fixedCount = 0;

    if (rawCells.length !== headerCount) {
      rowIssues.push({
        rowNumber,
        column: "Row Structure",
        severity: "warning",
        code: "COLUMN_COUNT_MISMATCH",
        rawValue: `${rawCells.length} cols (expected ${headerCount})`,
        fixPreview: "Extra columns truncated or padded",
        autoFixable: true,
      });
    }

    if (hadInvisibleChars) {
      if (applyFixes && rules.stripInvisibleChars) {
        fixedCount++;
      } else {
        rowIssues.push({
          rowNumber,
          column: "Text Fields",
          severity: "warning",
          code: "INVISIBLE_CHARS",
          rawValue: "Zero-width / control chars",
          fixPreview: "Strip invisible control characters",
          autoFixable: true,
        });
      }
    }

    let handle = mapped.Handle || "";
    const title = mapped.Title || "";

    if (!handle && title) {
      const slug = slugifyHandle(title, rowNumber);
      if (applyFixes && rules.autoGenerateHandles) {
        handle = slug;
        mapped.Handle = slug;
        fixedCount++;
      } else {
        rowIssues.push({
          rowNumber,
          column: "Handle",
          severity: "critical",
          code: "MISSING_HANDLE",
          rawValue: "(empty)",
          fixPreview: slug,
          autoFixable: true,
        });
      }
    } else if (handle && !/^[a-z0-9-]+$/.test(handle)) {
      const slug = slugifyHandle(handle, rowNumber);
      if (applyFixes && rules.autoGenerateHandles) {
        handle = slug;
        mapped.Handle = slug;
        fixedCount++;
      } else {
        rowIssues.push({
          rowNumber,
          column: "Handle",
          severity: "critical",
          code: "INVALID_HANDLE_CHARS",
          rawValue: handle,
          fixPreview: slug,
          autoFixable: true,
        });
      }
    }

    const isImageOnlyRow =
      Boolean(handle) &&
      !title &&
      !mapped["Variant Price"] &&
      !mapped["Variant SKU"] &&
      !mapped["Option1 Value"] &&
      !mapped["Option2 Value"] &&
      !mapped["Option3 Value"] &&
      Boolean(mapped["Image Src"]);

    if (!handle && !title) {
      rowIssues.push({
        rowNumber,
        column: "Handle",
        severity: "critical",
        code: "MISSING_HANDLE_AND_TITLE",
        rawValue: "(both empty)",
        fixPreview: "Manual Handle or Title required",
        autoFixable: false,
      });
    }

    if (mapped["Variant Price"]) {
      const priceRes = parseNumericPrice(mapped["Variant Price"]);
      if (!priceRes.ok) {
        rowIssues.push({
          rowNumber,
          column: "Variant Price",
          severity: "critical",
          code: priceRes.negative ? "NEGATIVE_PRICE" : "INVALID_PRICE",
          rawValue: mapped["Variant Price"],
          fixPreview: "Enter valid non-negative price (e.g. 19.99)",
          autoFixable: false,
        });
      } else if (priceRes.changed) {
        if (applyFixes && rules.normalizePrices) {
          mapped["Variant Price"] = priceRes.clean;
          fixedCount++;
        } else {
          rowIssues.push({
            rowNumber,
            column: "Variant Price",
            severity: "critical",
            code: "CURRENCY_IN_PRICE",
            rawValue: mapped["Variant Price"],
            fixPreview: priceRes.clean,
            autoFixable: true,
          });
        }
      }
    }

    if (mapped["Variant Compare At Price"]) {
      const cmpRes = parseNumericPrice(mapped["Variant Compare At Price"]);
      if (!cmpRes.ok) {
        rowIssues.push({
          rowNumber,
          column: "Variant Compare At Price",
          severity: "warning",
          code: "INVALID_COMPARE_PRICE",
          rawValue: mapped["Variant Compare At Price"],
          fixPreview: "Enter numeric value or clear",
          autoFixable: false,
        });
      } else if (cmpRes.changed) {
        if (applyFixes && rules.normalizePrices) {
          mapped["Variant Compare At Price"] = cmpRes.clean;
          fixedCount++;
        } else {
          rowIssues.push({
            rowNumber,
            column: "Variant Compare At Price",
            severity: "warning",
            code: "CURRENCY_IN_COMPARE_PRICE",
            rawValue: mapped["Variant Compare At Price"],
            fixPreview: cmpRes.clean,
            autoFixable: true,
          });
        }
      }
    }

    const basePrice = parseNumericPrice(mapped["Variant Price"]);
    const cmpPrice = parseNumericPrice(mapped["Variant Compare At Price"]);
    if (basePrice.ok && !basePrice.empty && cmpPrice.ok && !cmpPrice.empty && cmpPrice.num <= basePrice.num) {
      rowIssues.push({
        rowNumber,
        column: "Variant Compare At Price",
        severity: "warning",
        code: "COMPARE_AT_BELOW_PRICE",
        rawValue: `${mapped["Variant Compare At Price"]} <= ${mapped["Variant Price"]}`,
        fixPreview: "Compare-at price should exceed Variant Price",
        autoFixable: false,
      });
    }

    if (mapped["Variant Grams"]) {
      const wtRes = normalizeWeightGrams(mapped["Variant Grams"]);
      if (!wtRes.ok) {
        rowIssues.push({
          rowNumber,
          column: "Variant Grams",
          severity: "warning",
          code: "INVALID_WEIGHT",
          rawValue: mapped["Variant Grams"],
          fixPreview: "Use numeric grams (e.g. 500)",
          autoFixable: false,
        });
      } else if (wtRes.changed) {
        if (applyFixes && rules.normalizePrices) {
          mapped["Variant Grams"] = wtRes.clean;
          fixedCount++;
        } else {
          rowIssues.push({
            rowNumber,
            column: "Variant Grams",
            severity: "warning",
            code: "WEIGHT_UNIT_IN_GRAMS",
            rawValue: mapped["Variant Grams"],
            fixPreview: wtRes.clean,
            autoFixable: true,
          });
        }
      }
    }

    if (mapped["Variant Inventory Qty"]) {
      const qRaw = mapped["Variant Inventory Qty"].trim();
      if (!/^-?\d+(\.0+)?$/.test(qRaw)) {
        rowIssues.push({
          rowNumber,
          column: "Variant Inventory Qty",
          severity: "warning",
          code: "INVALID_INVENTORY_QTY",
          rawValue: qRaw,
          fixPreview: "Must be an integer",
          autoFixable: false,
        });
      } else if (/\.0+$/.test(qRaw)) {
        const cleanQty = String(Math.round(Number(qRaw)));
        if (applyFixes && rules.normalizePrices) {
          mapped["Variant Inventory Qty"] = cleanQty;
          fixedCount++;
        } else {
          rowIssues.push({
            rowNumber,
            column: "Variant Inventory Qty",
            severity: "warning",
            code: "FLOAT_INVENTORY_QTY",
            rawValue: qRaw,
            fixPreview: cleanQty,
            autoFixable: true,
          });
        }
      }
    }

    for (const boolCol of ["Published", "Variant Requires Shipping", "Variant Taxable"]) {
      if (mapped[boolCol]) {
        const bRes = normalizeBooleanValue(mapped[boolCol]);
        if (!bRes.ok) {
          rowIssues.push({
            rowNumber,
            column: boolCol,
            severity: "warning",
            code: "INVALID_BOOLEAN",
            rawValue: mapped[boolCol],
            fixPreview: "TRUE or FALSE",
            autoFixable: false,
          });
        } else if (bRes.changed) {
          if (applyFixes && rules.normalizeBooleans) {
            mapped[boolCol] = bRes.clean;
            fixedCount++;
          } else {
            rowIssues.push({
              rowNumber,
              column: boolCol,
              severity: "warning",
              code: "NON_STANDARD_BOOLEAN",
              rawValue: mapped[boolCol],
              fixPreview: bRes.clean,
              autoFixable: true,
            });
          }
        }
      }
    }

    if (mapped.Status) {
      const sRes = normalizeStatusValue(mapped.Status);
      if (!sRes.ok) {
        rowIssues.push({
          rowNumber,
          column: "Status",
          severity: "warning",
          code: "INVALID_STATUS",
          rawValue: mapped.Status,
          fixPreview: "active, draft, or archived",
          autoFixable: false,
        });
      } else if (sRes.changed) {
        if (applyFixes && rules.normalizeBooleans) {
          mapped.Status = sRes.clean;
          fixedCount++;
        } else {
          rowIssues.push({
            rowNumber,
            column: "Status",
            severity: "warning",
            code: "NON_STANDARD_STATUS",
            rawValue: mapped.Status,
            fixPreview: sRes.clean,
            autoFixable: true,
          });
        }
      }
    }

    for (const imgCol of ["Image Src", "Variant Image"]) {
      if (mapped[imgCol]) {
        const imgRes = normalizeImageUrl(mapped[imgCol]);
        if (!imgRes.ok) {
          rowIssues.push({
            rowNumber,
            column: imgCol,
            severity: "critical",
            code: "INVALID_IMAGE_URL",
            rawValue: mapped[imgCol],
            fixPreview: "Must be a valid public https:// URL",
            autoFixable: false,
          });
        } else if (imgRes.changed) {
          if (applyFixes && rules.upgradeHttpImages) {
            mapped[imgCol] = imgRes.clean;
            fixedCount++;
          } else {
            rowIssues.push({
              rowNumber,
              column: imgCol,
              severity: "warning",
              code: "IMAGE_URL_NEEDS_HTTPS",
              rawValue: mapped[imgCol],
              fixPreview: imgRes.clean,
              autoFixable: true,
            });
          }
        }
      }
    }

    if (mapped["Option1 Value"] && !mapped["Option1 Name"]) {
      if (applyFixes && rules.fixOptionNames) {
        mapped["Option1 Name"] = "Option 1";
        fixedCount++;
      } else {
        rowIssues.push({
          rowNumber,
          column: "Option1 Name",
          severity: "critical",
          code: "MISSING_OPTION_NAME",
          rawValue: "(empty)",
          fixPreview: "Option 1",
          autoFixable: true,
        });
      }
    }
    if (mapped["Option2 Value"] && !mapped["Option2 Name"]) {
      if (applyFixes && rules.fixOptionNames) {
        mapped["Option2 Name"] = "Option 2";
        fixedCount++;
      } else {
        rowIssues.push({
          rowNumber,
          column: "Option2 Name",
          severity: "critical",
          code: "MISSING_OPTION_NAME",
          rawValue: "(empty)",
          fixPreview: "Option 2",
          autoFixable: true,
        });
      }
    }
    if (mapped["Option3 Value"] && !mapped["Option3 Name"]) {
      if (applyFixes && rules.fixOptionNames) {
        mapped["Option3 Name"] = "Option 3";
        fixedCount++;
      } else {
        rowIssues.push({
          rowNumber,
          column: "Option3 Name",
          severity: "critical",
          code: "MISSING_OPTION_NAME",
          rawValue: "(empty)",
          fixPreview: "Option 3",
          autoFixable: true,
        });
      }
    }

    return { mapped, specs, isImageOnlyRow, rowIssues, fixedCount };
  }

  async function runValidationPass(file, options, onIssue, onRowPreview, phaseName) {
    const {
      encoding,
      delimiter,
      columnMappings,
      rules,
      rowOverrides,
      applyFixes,
      storeHandlesMap,
      storeSkusMap,
    } = options;

    const handleGroups = new Map();
    const skuTracker = new Map();
    let totalRows = 0;
    let fixedCountTotal = 0;
    let headerCount = columnMappings.length;
    let prevHandle = "";

    await streamCsvRecords(
      file,
      encoding,
      delimiter,
      async (rawCells, rowNumber, unclosedQuote) => {
        if (rowNumber === 1) {
          headerCount = rawCells.length;
          return;
        }
        const csvRowIndex = rowNumber;
        totalRows++;

        if (unclosedQuote) {
          onIssue({
            rowNumber: csvRowIndex,
            handle: "",
            sku: "",
            column: "Quotes",
            severity: "critical",
            code: "MALFORMED_CSV_QUOTES",
            rawValue: "Unclosed quote at EOF",
            fixPreview: "Check trailing quotation marks",
            autoFixable: false,
          });
        }

        const { mapped, specs, isImageOnlyRow, rowIssues, fixedCount } = mapAndTransformRow(
          rawCells,
          csvRowIndex,
          headerCount,
          columnMappings,
          rules,
          rowOverrides,
          applyFixes
        );

        fixedCountTotal += fixedCount;
        const handle = mapped.Handle || "";
        let sku = mapped["Variant SKU"] || "";

        if (handle) {
          if (prevHandle && prevHandle !== handle && handleGroups.has(handle)) {
            const g = handleGroups.get(handle);
            if (!g.nonContiguousWarned) {
              g.nonContiguousWarned = true;
              onIssue({
                rowNumber: csvRowIndex,
                handle,
                sku,
                column: "Handle",
                severity: "warning",
                code: "NON_CONTIGUOUS_HANDLE",
                rawValue: handle,
                fixPreview: "Group rows by Handle during export / bulk import",
                autoFixable: true,
              });
            }
          }
          prevHandle = handle;

          let group = handleGroups.get(handle);
          if (!group) {
            group = {
              firstRow: csvRowIndex,
              hasTitle: Boolean(mapped.Title),
              variantCount: 0,
              seenOptions: new Set(),
            };
            handleGroups.set(handle, group);
            if (!mapped.Title) {
              onIssue({
                rowNumber: csvRowIndex,
                handle,
                sku,
                column: "Title",
                severity: "critical",
                code: "MISSING_TITLE_FIRST_ROW",
                rawValue: "(empty)",
                fixPreview: "First row of Handle must include product Title",
                autoFixable: false,
              });
            }
            if (storeHandlesMap && storeHandlesMap[handle]) {
              onIssue({
                rowNumber: csvRowIndex,
                handle,
                sku,
                column: "Handle",
                severity: "warning",
                code: "STORE_HANDLE_EXISTS",
                rawValue: handle,
                fixPreview: `Exists in store (${storeHandlesMap[handle].title}) — import will update`,
                autoFixable: false,
              });
            }
          } else if (!group.hasTitle && mapped.Title) {
            group.hasTitle = true;
          }

          if (!isImageOnlyRow) {
            group.variantCount++;
            if (group.variantCount === 2049) {
              onIssue({
                rowNumber: csvRowIndex,
                handle,
                sku,
                column: "Variant",
                severity: "critical",
                code: "TOO_MANY_VARIANTS",
                rawValue: `${group.variantCount} variants`,
                fixPreview: "Shopify max 2048 variants per product",
                autoFixable: false,
              });
            }
            const optKey = `${mapped["Option1 Value"] || "Default Title"}||${mapped["Option2 Value"] || ""}||${mapped["Option3 Value"] || ""}`;
            if (group.seenOptions.has(optKey)) {
              onIssue({
                rowNumber: csvRowIndex,
                handle,
                sku,
                column: "Option Values",
                severity: "critical",
                code: "DUPLICATE_VARIANT_OPTIONS",
                rawValue: optKey.replace(/\|\|/g, " / "),
                fixPreview: "Each variant under a Handle needs unique option values",
                autoFixable: false,
              });
            } else {
              group.seenOptions.add(optKey);
            }
          }
        }

        if (sku) {
          if (skuTracker.has(sku)) {
            const first = skuTracker.get(sku);
            if (applyFixes && rules.dedupeSkus) {
              sku = `${sku}-${csvRowIndex}`;
              mapped["Variant SKU"] = sku;
              fixedCountTotal++;
            } else {
              onIssue({
                rowNumber: csvRowIndex,
                handle,
                sku,
                column: "Variant SKU",
                severity: "warning",
                code: "DUPLICATE_SKU_IN_CSV",
                rawValue: sku,
                fixPreview: `${sku}-${csvRowIndex} (first seen row ${first})`,
                autoFixable: true,
              });
            }
          } else {
            skuTracker.set(sku, csvRowIndex);
          }

          if (storeSkusMap && storeSkusMap[sku] && storeSkusMap[sku].handle !== handle) {
            onIssue({
              rowNumber: csvRowIndex,
              handle,
              sku,
              column: "Variant SKU",
              severity: "critical",
              code: "STORE_SKU_CONFLICT",
              rawValue: sku,
              fixPreview: `Already assigned in store to handle "${storeSkusMap[sku].handle}"`,
              autoFixable: false,
            });
          }
        }

        for (const iss of rowIssues) {
          onIssue({ handle, sku, ...iss });
        }

        if (onRowPreview) {
          onRowPreview({
            rowNumber: csvRowIndex,
            handle: mapped.Handle || "",
            title: mapped.Title || "",
            sku: mapped["Variant SKU"] || "",
            price: mapped["Variant Price"] || "",
            qty: mapped["Variant Inventory Qty"] || "",
            image: mapped["Image Src"] || mapped["Variant Image"] || "",
            status: mapped.Status || "",
            specsCount: specs.length,
            issueCount: rowIssues.length,
          });
        }
      },
      (pct, rowsDone) => {
        if (postProgress) postProgress({ phase: phaseName, percent: pct, rowsDone });
      }
    );

    return { totalRows, fixedCountTotal, handleGroups, skuTracker };
  }

  async function analyze(file, options) {
    const previewRows = [];
    const issues = [];
    const summaryByCode = {};
    let criticalCount = 0;
    let warningCount = 0;
    let autoFixableCount = 0;
    let storeConflictCount = 0;

    const { totalRows, fixedCountTotal, handleGroups, skuTracker } = await runValidationPass(
      file,
      options,
      (issue) => {
        summaryByCode[issue.code] = (summaryByCode[issue.code] || 0) + 1;
        if (issue.severity === "critical") criticalCount++;
        else warningCount++;
        if (issue.autoFixable) autoFixableCount++;
        if (issue.code === "STORE_SKU_CONFLICT" || issue.code === "STORE_HANDLE_EXISTS") {
          storeConflictCount++;
        }
        if (issues.length < ISSUE_CAP) {
          issues.push({ id: `${issue.rowNumber}-${issue.code}-${issues.length}`, ...issue });
        }
      },
      (previewRow) => {
        if (previewRows.length < PREVIEW_CAP) {
          previewRows.push(previewRow);
        }
      },
      "analyze"
    );

    if (options.encoding !== "utf-8") {
      summaryByCode.NON_UTF8_ENCODING = 1;
    }
    if (file.size > 15 * 1024 * 1024) {
      summaryByCode.OVERSIZE_FOR_SHOPIFY_CSV = 1;
    }

    return {
      totalRows,
      productCount: handleGroups.size,
      criticalCount,
      warningCount,
      autoFixableCount,
      fixedCountTotal,
      storeConflictCount,
      summaryByCode,
      issues,
      issuesTruncated: criticalCount + warningCount > ISSUE_CAP,
      previewRows,
      previewTruncated: totalRows > PREVIEW_CAP,
      uniqueHandles: Array.from(handleGroups.keys()),
      uniqueSkus: Array.from(skuTracker.keys()),
      applyFixes: options.applyFixes,
      oversizedForNativeCsv: file.size > 14.5 * 1024 * 1024,
    };
  }

  async function buildCsvChunks(file, options) {
    const {
      encoding,
      delimiter,
      columnMappings,
      rules,
      rowOverrides,
      applyFixes,
      maxChunkMb,
      excludeCriticalRows,
      includeUtf8Bom,
    } = options;

    const mappedStandardCols = [];
    const seenCols = new Set();
    for (const m of columnMappings) {
      if (m.targetField !== "__IGNORE__" && m.targetField !== "__SPEC__" && !seenCols.has(m.targetField)) {
        seenCols.add(m.targetField);
        mappedStandardCols.push(m.targetField);
      }
    }
    if (applyFixes && rules.autoGenerateHandles && !seenCols.has("Handle")) {
      mappedStandardCols.unshift("Handle");
      seenCols.add("Handle");
    }
    if (applyFixes && rules.fixOptionNames) {
      if (seenCols.has("Option1 Value") && !seenCols.has("Option1 Name")) {
        mappedStandardCols.push("Option1 Name");
        seenCols.add("Option1 Name");
      }
      if (seenCols.has("Option2 Value") && !seenCols.has("Option2 Name")) {
        mappedStandardCols.push("Option2 Name");
        seenCols.add("Option2 Name");
      }
      if (seenCols.has("Option3 Value") && !seenCols.has("Option3 Name")) {
        mappedStandardCols.push("Option3 Name");
        seenCols.add("Option3 Name");
      }
    }

    const headerLine = `${mappedStandardCols.map(csvEscape).join(",")}\r\n`;
    const encoder = new TextEncoder();
    const headerBytes = encoder.encode(headerLine).length;
    const bomBytes = includeUtf8Bom ? new Uint8Array([0xef, 0xbb, 0xbf]) : null;
    const maxBytes = Math.max(1, Number(maxChunkMb || 14)) * 1024 * 1024;
    const headerCount = columnMappings.length;

    const skuTracker = new Map();
    const chunks = [];
    let currentParts = bomBytes ? [bomBytes, headerLine] : [headerLine];
    let currentBytes = (bomBytes ? 3 : 0) + headerBytes;
    let currentRowCount = 0;
    let currentHandleSet = new Set();

    let activeHandle = null;
    let activeGroupLines = [];
    let activeGroupBytes = 0;
    let skippedRows = 0;
    let exportedRows = 0;

    function flushActiveGroup() {
      if (activeGroupLines.length === 0) return;
      if (currentRowCount > 0 && currentBytes + activeGroupBytes > maxBytes) {
        chunks.push({
          partIndex: chunks.length + 1,
          rowCount: currentRowCount,
          productCount: currentHandleSet.size,
          byteSize: currentBytes,
          blob: new Blob(currentParts, { type: "text/csv;charset=utf-8" }),
        });
        currentParts = bomBytes ? [bomBytes, headerLine] : [headerLine];
        currentBytes = (bomBytes ? 3 : 0) + headerBytes;
        currentRowCount = 0;
        currentHandleSet = new Set();
      }
      for (const line of activeGroupLines) {
        currentParts.push(line);
      }
      currentBytes += activeGroupBytes;
      currentRowCount += activeGroupLines.length;
      if (activeHandle) currentHandleSet.add(activeHandle);
      activeGroupLines = [];
      activeGroupBytes = 0;
    }

    await streamCsvRecords(
      file,
      encoding,
      delimiter,
      async (rawCells, rowNumber) => {
        if (rowNumber === 1) return;
        const { mapped, rowIssues } = mapAndTransformRow(
          rawCells,
          rowNumber,
          headerCount,
          columnMappings,
          rules,
          rowOverrides,
          applyFixes
        );

        let sku = mapped["Variant SKU"] || "";
        if (sku) {
          if (skuTracker.has(sku) && applyFixes && rules.dedupeSkus) {
            sku = `${sku}-${rowNumber}`;
            mapped["Variant SKU"] = sku;
          } else {
            skuTracker.set(sku, rowNumber);
          }
        }

        const hasCritical = rowIssues.some((iss) => iss.severity === "critical");
        if (excludeCriticalRows && hasCritical) {
          skippedRows++;
          return;
        }

        const handle = mapped.Handle || `__row_${rowNumber}`;
        if (activeHandle !== null && handle !== activeHandle) {
          flushActiveGroup();
        }
        activeHandle = handle;

        const rowCsv = `${mappedStandardCols.map((col) => csvEscape(mapped[col] ?? "")).join(",")}\r\n`;
        activeGroupLines.push(rowCsv);
        activeGroupBytes += encoder.encode(rowCsv).length;
        exportedRows++;
      },
      (pct, rowsDone) => {
        if (postProgress) postProgress({ phase: "export", percent: pct, rowsDone });
      }
    );

    flushActiveGroup();
    if (currentRowCount > 0 || chunks.length === 0) {
      chunks.push({
        partIndex: chunks.length + 1,
        rowCount: currentRowCount,
        productCount: currentHandleSet.size,
        byteSize: currentBytes,
        blob: new Blob(currentParts, { type: "text/csv;charset=utf-8" }),
      });
    }

    return { chunks, exportedRows, skippedRows, columns: mappedStandardCols };
  }

  async function buildErrorReportCsv(file, options) {
    const header = "Row,Handle,SKU,Severity,Code,Column,Raw Value,Suggested Fix,Auto-Fixable\r\n";
    const parts = [header];

    await runValidationPass(
      file,
      options,
      (iss) => {
        const line =
          [
            iss.rowNumber,
            iss.handle || "",
            iss.sku || "",
            iss.severity,
            iss.code,
            iss.column,
            iss.rawValue,
            iss.fixPreview,
            iss.autoFixable ? "TRUE" : "FALSE",
          ]
            .map(csvEscape)
            .join(",") + "\r\n";
        parts.push(line);
      },
      null,
      "report"
    );

    return new Blob(parts, { type: "text/csv;charset=utf-8" });
  }

  async function buildBulkBatches(file, options) {
    const { encoding, delimiter, columnMappings, rules, rowOverrides, defaultStatus, skipInvalid } = options;
    const productsMap = new Map();
    const headerCount = columnMappings.length;
    const skuTracker = new Map();

    await streamCsvRecords(
      file,
      encoding,
      delimiter,
      async (rawCells, rowNumber) => {
        if (rowNumber === 1) return;
        const { mapped, specs, isImageOnlyRow, rowIssues } = mapAndTransformRow(
          rawCells,
          rowNumber,
          headerCount,
          columnMappings,
          rules,
          rowOverrides,
          true
        );

        const handle = mapped.Handle || "";
        if (!handle) return;

        let sku = mapped["Variant SKU"] || "";
        if (sku) {
          if (skuTracker.has(sku) && rules.dedupeSkus) {
            sku = `${sku}-${rowNumber}`;
            mapped["Variant SKU"] = sku;
          } else {
            skuTracker.set(sku, rowNumber);
          }
        }

        let prod = productsMap.get(handle);
        if (!prod) {
          prod = {
            handle,
            title: mapped.Title || "",
            descriptionHtml: mapped["Body (HTML)"] || "",
            vendor: mapped.Vendor || "",
            productType: mapped.Type || "",
            tags: mapped.Tags || "",
            status: mapped.Status || "",
            seoTitle: mapped["SEO Title"] || "",
            seoDescription: mapped["SEO Description"] || "",
            filesMap: new Map(),
            optionsOrder: [],
            optionsValuesMap: new Map(),
            variants: [],
            seenVariantKeys: new Set(),
            specsMap: new Map(),
            hasCritical: false,
          };
          productsMap.set(handle, prod);
        } else {
          if (!prod.title && mapped.Title) prod.title = mapped.Title;
          if (!prod.descriptionHtml && mapped["Body (HTML)"]) prod.descriptionHtml = mapped["Body (HTML)"];
          if (!prod.vendor && mapped.Vendor) prod.vendor = mapped.Vendor;
          if (!prod.productType && mapped.Type) prod.productType = mapped.Type;
          if (!prod.tags && mapped.Tags) prod.tags = mapped.Tags;
          if (!prod.status && mapped.Status) prod.status = mapped.Status;
          if (!prod.seoTitle && mapped["SEO Title"]) prod.seoTitle = mapped["SEO Title"];
          if (!prod.seoDescription && mapped["SEO Description"]) prod.seoDescription = mapped["SEO Description"];
        }

        if (rowIssues.some((iss) => iss.severity === "critical")) {
          prod.hasCritical = true;
        }

        for (const sp of specs) {
          if (sp.label && sp.value && !prod.specsMap.has(sp.label)) {
            prod.specsMap.set(sp.label, sp.value);
          }
        }

        if (mapped["Image Src"]) {
          const imgRes = normalizeImageUrl(mapped["Image Src"]);
          if (imgRes.ok && imgRes.clean && !prod.filesMap.has(imgRes.clean)) {
            prod.filesMap.set(imgRes.clean, {
              originalSource: imgRes.clean,
              alt: mapped["Image Alt Text"] || prod.title || handle,
              contentType: "IMAGE",
            });
          }
        }

        let variantImgUrl = "";
        if (mapped["Variant Image"]) {
          const vImgRes = normalizeImageUrl(mapped["Variant Image"]);
          if (vImgRes.ok && vImgRes.clean) {
            variantImgUrl = vImgRes.clean;
            if (!prod.filesMap.has(variantImgUrl)) {
              prod.filesMap.set(variantImgUrl, {
                originalSource: variantImgUrl,
                alt: prod.title || handle,
                contentType: "IMAGE",
              });
            }
          }
        }

        if (!isImageOnlyRow) {
          const optPairs = [];
          for (let idx = 1; idx <= 3; idx++) {
            const oName = mapped[`Option${idx} Name`];
            const oVal = mapped[`Option${idx} Value`];
            if (oName && oVal) {
              optPairs.push({ optionName: oName, name: oVal });
            } else if (oVal && !oName) {
              optPairs.push({ optionName: `Option ${idx}`, name: oVal });
            }
          }
          if (optPairs.length === 0) {
            optPairs.push({ optionName: "Title", name: "Default Title" });
          }

          for (const pair of optPairs) {
            if (!prod.optionsValuesMap.has(pair.optionName)) {
              prod.optionsValuesMap.set(pair.optionName, new Set());
              prod.optionsOrder.push(pair.optionName);
            }
            prod.optionsValuesMap.get(pair.optionName).add(pair.name);
          }

          const vKey = optPairs.map((p) => `${p.optionName}=${p.name}`).join("||");
          if (!prod.seenVariantKeys.has(vKey)) {
            prod.seenVariantKeys.add(vKey);
            const priceRes = parseNumericPrice(mapped["Variant Price"]);
            const cmpRes = parseNumericPrice(mapped["Variant Compare At Price"]);
            const wtRes = normalizeWeightGrams(mapped["Variant Grams"]);
            const costRes = parseNumericPrice(mapped["Cost per item"]);
            const reqShipRes = normalizeBooleanValue(mapped["Variant Requires Shipping"]);

            const variantInput = {
              optionValues: optPairs,
              price: priceRes.ok && !priceRes.empty ? priceRes.clean : "0.00",
            };
            if (cmpRes.ok && !cmpRes.empty) {
              variantInput.compareAtPrice = cmpRes.clean;
            }
            if (mapped["Variant Barcode"]) {
              variantInput.barcode = mapped["Variant Barcode"];
            }
            const invPolicy = String(mapped["Variant Inventory Policy"] || "").trim().toUpperCase();
            if (invPolicy === "CONTINUE" || invPolicy === "DENY") {
              variantInput.inventoryPolicy = invPolicy;
            }

            const inventoryItem = {};
            if (sku) inventoryItem.sku = sku;
            if (costRes.ok && !costRes.empty) inventoryItem.cost = costRes.clean;
            if (reqShipRes.ok && !reqShipRes.empty) {
              inventoryItem.requiresShipping = reqShipRes.clean === "TRUE";
            }
            if (wtRes.ok && !wtRes.empty && Number(wtRes.clean) > 0) {
              inventoryItem.measurement = {
                weight: {
                  value: Number(wtRes.clean),
                  unit: "GRAMS",
                },
              };
            }
            if (Object.keys(inventoryItem).length > 0) {
              variantInput.inventoryItem = inventoryItem;
            }
            if (variantImgUrl) {
              variantInput.file = {
                originalSource: variantImgUrl,
                contentType: "IMAGE",
              };
            }
            prod.variants.push(variantInput);
          }
        }
      },
      (pct, rowsDone) => {
        if (postProgress) postProgress({ phase: "bulk_prepare", percent: pct, rowsDone });
      }
    );

    const BATCH_MAX_BYTES = 3.5 * 1024 * 1024;
    const BATCH_MAX_PRODUCTS = 2000;
    const encoder = new TextEncoder();
    const batches = [];
    let currentLines = [];
    let currentBytes = 0;
    let totalProducts = 0;
    let skippedProducts = 0;
    let hasSpecs = false;

    for (const prod of productsMap.values()) {
      if (!prod.title || (skipInvalid && prod.hasCritical)) {
        skippedProducts++;
        continue;
      }

      const statusUpper = String(prod.status || defaultStatus || "DRAFT").toUpperCase();
      const input = {
        handle: prod.handle,
        title: prod.title,
        status: ["ACTIVE", "DRAFT", "ARCHIVED"].includes(statusUpper) ? statusUpper : "DRAFT",
      };
      if (prod.descriptionHtml) input.descriptionHtml = prod.descriptionHtml;
      if (prod.vendor) input.vendor = prod.vendor;
      if (prod.productType) input.productType = prod.productType;
      if (prod.tags) {
        const tagList = prod.tags
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean);
        if (tagList.length > 0) input.tags = tagList;
      }
      if (prod.seoTitle || prod.seoDescription) {
        input.seo = {
          ...(prod.seoTitle ? { title: prod.seoTitle } : {}),
          ...(prod.seoDescription ? { description: prod.seoDescription } : {}),
        };
      }
      if (prod.filesMap.size > 0) {
        input.files = Array.from(prod.filesMap.values()).slice(0, 250);
      }

      const productOptions = prod.optionsOrder.map((optName) => ({
        name: optName,
        values: Array.from(prod.optionsValuesMap.get(optName)).map((v) => ({ name: v })),
      }));
      input.productOptions =
        productOptions.length > 0
          ? productOptions
          : [{ name: "Title", values: [{ name: "Default Title" }] }];

      input.variants =
        prod.variants.length > 0
          ? prod.variants
          : [{ optionValues: [{ optionName: "Title", name: "Default Title" }], price: "0.00" }];

      if (prod.specsMap.size > 0) {
        hasSpecs = true;
        const rows = Array.from(prod.specsMap.entries()).map(([label, value]) => ({
          group: "Specifications",
          label,
          value,
        }));
        input.metafields = [
          {
            namespace: "$app",
            key: "spec_matrix",
            type: "json",
            value: JSON.stringify({
              updatedAt: new Date().toISOString().slice(0, 10),
              rows,
            }),
          },
        ];
      }

      const line = `${JSON.stringify({ identifier: { handle: prod.handle }, input })}\n`;
      const lineBytes = encoder.encode(line).length;

      if (
        currentLines.length > 0 &&
        (currentBytes + lineBytes > BATCH_MAX_BYTES || currentLines.length >= BATCH_MAX_PRODUCTS)
      ) {
        batches.push({
          jsonl: currentLines.join(""),
          productCount: currentLines.length,
          byteSize: currentBytes,
        });
        currentLines = [];
        currentBytes = 0;
      }

      currentLines.push(line);
      currentBytes += lineBytes;
      totalProducts++;
    }

    if (currentLines.length > 0) {
      batches.push({
        jsonl: currentLines.join(""),
        productCount: currentLines.length,
        byteSize: currentBytes,
      });
    }

    return { batches, totalProducts, skippedProducts, hasSpecs };
  }

  return {
    sniff,
    analyze,
    buildCsvChunks,
    buildErrorReportCsv,
    buildBulkBatches,
  };
}

function buildSampleDirtyCsvFile() {
  const rows = [
    "SPU,商品名称,Body (HTML),Brand,Type,Tags,Published,Option1 Name,Option1 Value,Option2 Name,Option2 Value,SKU,Price,Compare At Price,Stock,Weight,Barcode,Image Src,Material,Country of Origin,Certification,Status",
    'tee-organic-01,"Organic Cotton Crew Tee\u200B","<p>Soft combed organic cotton everyday tee.</p>",NordicBasics,T-Shirts,"organic, essentials, summer",yes,Color,Forest Green,Size,M,NB-TEE-FG-M,$29.90,$39.90,120.0,220g,194252000101,//cdn.shopify.com/s/files/1/0000/0001/files/green-tee.jpg,100% Organic Cotton,Portugal,GOTS Certified,上架',
    'tee-organic-01,"Organic Cotton Crew Tee","<p>Soft combed organic cotton everyday tee.</p>",NordicBasics,T-Shirts,"organic, essentials, summer",yes,Color,Forest Green,Size,L,NB-TEE-FG-L,"$29.90","$25.00",85,0.24kg,194252000102,http://cdn.shopify.com/s/files/1/0000/0001/files/green-tee-l.jpg,100% Organic Cotton,Portugal,GOTS Certified,1',
    ',"Merino Travel Hoodie","<p>Breathable merino wool zip hoodie.</p>",NordicBasics,Hoodies,"merino, travel",1,,Charcoal,,XL,NB-HOOD-CH-XL,"¥499.00","¥699.00",40,480g,194252000201,https://cdn.shopify.com/s/files/1/0000/0001/files/hoodie.jpg,80% Merino Wool / 20% Nylon,New Zealand,ZQ Merino,active',
    'Bad Handle Name!,"Ceramic Pour-Over Dripper","<p>Hand-glazed ceramic coffee dripper.</p>",KansoHome,Coffee Gear,"coffee, ceramic",TRUE,Color,Matte Black,,,NB-TEE-FG-M,TBD,45.00,15,350g,194252000301,C:\\Users\\demo\\dripper.jpg,Stoneware Ceramic,Japan,Food Safe FDA,active',
    'ceramic-dripper,"Ceramic Pour-Over Dripper","",KansoHome,Coffee Gear,"coffee",TRUE,Color,Stone White,,,KH-DRIP-SW,34.00,45.00,32,350g,194252000302,https://cdn.shopify.com/s/files/1/0000/0001/files/dripper-white.jpg,Stoneware Ceramic,Japan,Food Safe FDA,active',
  ].join("\r\n");
  return new File([rows], "sample-dirty-supplier-catalog.csv", { type: "text/csv;charset=utf-8" });
}

function buildStressTestCsvFile(rowTarget = 25000) {
  const header =
    "Handle,Title,Body (HTML),Vendor,Type,Tags,Published,Option1 Name,Option1 Value,Variant SKU,Variant Price,Variant Compare At Price,Variant Inventory Qty,Variant Grams,Image Src,Material,Origin,Status\r\n";
  const parts = [header];
  const colors = ["Black", "Ivory", "Sage", "Navy", "Terracotta"];
  const sizes = ["XS", "S", "M", "L", "XL"];
  let count = 0;
  let productIdx = 1;

  while (count < rowTarget) {
    const handle = `stress-catalog-item-${productIdx}`;
    const title = `Catalog Benchmark Product ${productIdx}`;
    for (let v = 0; v < 5 && count < rowTarget; v++) {
      const color = colors[v % colors.length];
      const size = sizes[(productIdx + v) % sizes.length];
      const sku = `STRESS-${productIdx}-${v + 1}`;
      const price = v === 0 && productIdx % 50 === 0 ? "$39.50" : "39.50";
      const img =
        v === 0 && productIdx % 40 === 0
          ? "//cdn.example.com/demo/product.jpg"
          : "https://cdn.example.com/demo/product.jpg";
      parts.push(
        `${handle},"${title}","<p>Benchmark description for item ${productIdx}.</p>",BenchBrand,Apparel,"benchmark, bulk",TRUE,Variant,"${color} / ${size}",${sku},${price},59.00,50,250,${img},Recycled Polyester,Vietnam,active\r\n`
      );
      count++;
    }
    productIdx++;
  }
  return new File(parts, `stress-test-${rowTarget}-rows.csv`, { type: "text/csv;charset=utf-8" });
}

function formatBytes(bytes) {
  const n = Number(bytes || 0);
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

export default function CsvImportPrepApp() {
  const {
    shop,
    shopName,
    currencyCode,
    productsCount,
    appInstallationId,
    config: initialConfig,
    hasSpecDefinition: initialHasSpecDef,
  } = useLoaderData();

  const shopify = useAppBridge();
  const configFetcher = useFetcher();
  const preflightFetcher = useFetcher();
  const bulkFetcher = useFetcher();

  const [config, setConfig] = useState(initialConfig);
  const [hasSpecDef, setHasSpecDef] = useState(initialHasSpecDef);
  const [selectedTab, setSelectedTab] = useState(0);

  const [activeFile, setActiveFile] = useState(null);
  const [sniffData, setSniffData] = useState(null);
  const [encodingOverride, setEncodingOverride] = useState("auto");
  const [delimiterOverride, setDelimiterOverride] = useState("auto");
  const [columnMappings, setColumnMappings] = useState([]);
  const [applyFixes, setApplyFixes] = useState(false);
  const [rowOverrides, setRowOverrides] = useState({});

  const [analysis, setAnalysis] = useState(null);
  const [workerProgress, setWorkerProgress] = useState({ active: false, phase: "", percent: 0, rowsDone: 0 });
  const [workerError, setWorkerError] = useState("");

  const [issueFilter, setIssueFilter] = useState("all");
  const [issuePage, setIssuePage] = useState(1);
  const [previewPage, setPreviewPage] = useState(1);
  const [editingIssue, setEditingIssue] = useState(null);
  const [editFieldValue, setEditFieldValue] = useState("");

  const [storeHandlesMap, setStoreHandlesMap] = useState({});
  const [storeSkusMap, setStoreSkusMap] = useState({});
  const [preflightState, setPreflightState] = useState({
    running: false,
    doneBatches: 0,
    totalBatches: 0,
    checkedHandles: 0,
    checkedSkus: 0,
  });
  const preflightQueueRef = useRef([]);

  const [exportedChunks, setExportedChunks] = useState([]);
  const [excludeCriticalExport, setExcludeCriticalExport] = useState(true);
  const [presetName, setPresetName] = useState("");

  const [bulkModalOpen, setBulkModalOpen] = useState(false);
  const [skipInvalidBulk, setSkipInvalidBulk] = useState(true);
  const [importMode, setImportMode] = useState("auto");
  const [bulkState, setBulkState] = useState({
    running: false,
    mode: "bulk",
    phase: "",
    batches: [],
    directBatches: [],
    currentBatch: 0,
    operationId: null,
    status: "",
    objectCount: 0,
    rootObjectCount: 0,
    hasSpecs: false,
    fallbackNotice: "",
    resultSummary: null,
    error: "",
  });

  const workerRef = useRef(null);
  const pendingWorkerTasksRef = useRef(new Map());
  const taskIdCounterRef = useRef(1);
  const fallbackEngineRef = useRef(null);
  const lastHandledPreflightRef = useRef(null);
  const lastHandledBulkRef = useRef(null);
  const directCancelRef = useRef(false);
  const directTimerRef = useRef(null);

  const lang = config.language === "zh" ? "zh" : "en";
  const t = I18N[lang];

  const notifyToast = useCallback(
    (msg) => {
      try {
        if (typeof window !== "undefined" && shopify?.toast?.show) {
          shopify.toast.show(msg);
        }
      } catch {
        // ignore toast errors outside embedded admin
      }
    },
    [shopify]
  );

  useEffect(() => {
    if (typeof window === "undefined") return undefined;

    let blobUrl = null;
    try {
      const workerCode = [
        `const createCsvEngine = ${createCsvEngine.toString()};`,
        `const engine = createCsvEngine((prog) => self.postMessage({ type: "progress", payload: prog }));`,
        `self.onmessage = async (event) => {`,
        `  const { id, action, file, options } = event.data;`,
        `  try {`,
        `    if (typeof engine[action] !== "function") throw new Error("Unknown worker action: " + action);`,
        `    const result = await engine[action](file, options);`,
        `    self.postMessage({ type: "result", id, ok: true, result });`,
        `  } catch (err) {`,
        `    self.postMessage({ type: "result", id, ok: false, error: err && err.message ? err.message : String(err) });`,
        `  }`,
        `};`,
      ].join("\n");

      const blob = new Blob([workerCode], { type: "application/javascript" });
      blobUrl = URL.createObjectURL(blob);
      const worker = new Worker(blobUrl);

      worker.onmessage = (event) => {
        const msg = event.data;
        if (msg.type === "progress") {
          setWorkerProgress({
            active: true,
            phase: msg.payload.phase,
            percent: msg.payload.percent,
            rowsDone: msg.payload.rowsDone,
          });
        } else if (msg.type === "result") {
          const resolver = pendingWorkerTasksRef.current.get(msg.id);
          if (resolver) {
            pendingWorkerTasksRef.current.delete(msg.id);
            if (msg.ok) resolver.resolve(msg.result);
            else resolver.reject(new Error(msg.error));
          }
        }
      };

      worker.onerror = () => {
        workerRef.current = null;
      };

      workerRef.current = worker;
    } catch {
      workerRef.current = null;
    }

    return () => {
      if (directTimerRef.current) {
        clearTimeout(directTimerRef.current);
        directTimerRef.current = null;
      }
      if (workerRef.current) {
        workerRef.current.terminate();
        workerRef.current = null;
      }
      if (blobUrl) URL.revokeObjectURL(blobUrl);
    };
  }, []);

  const runEngineTask = useCallback(async (actionName, file, options) => {
    setWorkerError("");
    setWorkerProgress({ active: true, phase: actionName, percent: 0, rowsDone: 0 });
    try {
      if (workerRef.current) {
        const id = taskIdCounterRef.current++;
        const result = await new Promise((resolve, reject) => {
          pendingWorkerTasksRef.current.set(id, { resolve, reject });
          workerRef.current.postMessage({ id, action: actionName, file, options });
        });
        return result;
      }
      if (!fallbackEngineRef.current) {
        fallbackEngineRef.current = createCsvEngine((prog) => {
          setWorkerProgress({
            active: true,
            phase: prog.phase,
            percent: prog.percent,
            rowsDone: prog.rowsDone,
          });
        });
      }
      return await fallbackEngineRef.current[actionName](file, options);
    } finally {
      setWorkerProgress((prev) => ({ ...prev, active: false }));
    }
  }, []);

  const runSniff = useCallback(
    async (file, encOv, delOv) => {
      try {
        const res = await runEngineTask("sniff", file, {
          encoding: encOv,
          delimiter: delOv,
        });
        setSniffData(res);
        setColumnMappings(res.columnMappings);
        setAnalysis(null);
        setExportedChunks([]);
        setStoreHandlesMap({});
        setStoreSkusMap({});
        setRowOverrides({});
        setApplyFixes(false);
        return res;
      } catch (err) {
        setWorkerError(err.message);
        return null;
      }
    },
    [runEngineTask]
  );

  const runAnalyze = useCallback(
    async (
      file,
      mappingsOverride,
      fixesFlag,
      overridesMap,
      handlesMapArg,
      skusMapArg,
      sniffObj
    ) => {
      if (!file || !sniffObj) return null;
      try {
        const res = await runEngineTask("analyze", file, {
          encoding: sniffObj.encoding,
          delimiter: sniffObj.delimiter,
          columnMappings: mappingsOverride,
          rules: config,
          rowOverrides: overridesMap,
          applyFixes: fixesFlag,
          storeHandlesMap: handlesMapArg,
          storeSkusMap: skusMapArg,
        });
        setAnalysis(res);
        setIssuePage(1);
        setPreviewPage(1);
        return res;
      } catch (err) {
        setWorkerError(err.message);
        return null;
      }
    },
    [config, runEngineTask]
  );

  const handleFileSelected = useCallback(
    async (file) => {
      setActiveFile(file);
      setEncodingOverride("auto");
      setDelimiterOverride("auto");
      const sniffed = await runSniff(file, "auto", "auto");
      if (sniffed) {
        await runAnalyze(file, sniffed.columnMappings, false, {}, {}, {}, sniffed);
        setSelectedTab(1);
      }
    },
    [runSniff, runAnalyze]
  );

  const handleDropZoneDrop = useCallback(
    (_dropFiles, acceptedFiles) => {
      if (acceptedFiles?.[0]) {
        handleFileSelected(acceptedFiles[0]);
      }
    },
    [handleFileSelected]
  );

  const handleMappingChange = (colIndex, newTarget) => {
    setColumnMappings((prev) =>
      prev.map((m) =>
        m.index === colIndex
          ? {
              ...m,
              targetField: newTarget,
              specLabel: newTarget === "__SPEC__" ? m.specLabel || m.rawHeader : "",
              confidence: "manual",
            }
          : m
      )
    );
  };

  const handleSpecLabelChange = (colIndex, newLabel) => {
    setColumnMappings((prev) =>
      prev.map((m) => (m.index === colIndex ? { ...m, specLabel: newLabel } : m))
    );
  };

  const persistConfig = (nextConfig) => {
    setConfig(nextConfig);
    const fd = new FormData();
    fd.append("intent", "save_config");
    fd.append("appInstallationId", appInstallationId || "");
    fd.append("config", JSON.stringify(nextConfig));
    configFetcher.submit(fd, { method: "post" });
  };

  useEffect(() => {
    if (configFetcher.state === "idle" && configFetcher.data) {
      if (configFetcher.data.intent === "save_config") {
        if (configFetcher.data.ok) {
          notifyToast(lang === "zh" ? "设置已保存" : "Settings saved");
        } else if (configFetcher.data.error) {
          notifyToast(configFetcher.data.error);
        }
      } else if (configFetcher.data.intent === "ensure_spec_definition") {
        if (configFetcher.data.ok) {
          setHasSpecDef(true);
          notifyToast(
            lang === "zh"
              ? "前台规格元字段 $app.spec_matrix 已就绪"
              : "Storefront spec metafield definition is ready"
          );
        } else {
          notifyToast(configFetcher.data.error || "Metafield setup error");
        }
      }
    }
  }, [configFetcher.state, configFetcher.data, lang, notifyToast]);

  const startPreflightCheck = () => {
    if (!analysis) return;
    const handles = analysis.uniqueHandles || [];
    const skus = analysis.uniqueSkus || [];
    const batches = [];
    const maxLen = Math.max(handles.length, skus.length);
    for (let i = 0; i < maxLen; i += 40) {
      batches.push({
        handles: handles.slice(i, i + 40),
        skus: skus.slice(i, i + 40),
      });
    }
    if (batches.length === 0) {
      notifyToast(lang === "zh" ? "没有需要查重的 Handle 或 SKU" : "No handles or SKUs to check.");
      return;
    }

    setStoreHandlesMap({});
    setStoreSkusMap({});
    preflightQueueRef.current = batches.slice(1);
    setPreflightState({
      running: true,
      doneBatches: 0,
      totalBatches: batches.length,
      checkedHandles: 0,
      checkedSkus: 0,
    });

    const fd = new FormData();
    fd.append("intent", "preflight_check");
    fd.append("handles", JSON.stringify(batches[0].handles));
    fd.append("skus", JSON.stringify(batches[0].skus));
    preflightFetcher.submit(fd, { method: "post" });
  };

  useEffect(() => {
    if (preflightFetcher.state !== "idle" || !preflightFetcher.data || !preflightState.running) {
      return;
    }
    const res = preflightFetcher.data;
    if (lastHandledPreflightRef.current === res) return;
    lastHandledPreflightRef.current = res;
    if (!res.ok) {
      setPreflightState((prev) => ({ ...prev, running: false }));
      setWorkerError(res.error || "Store preflight lookup failed.");
      return;
    }

    const nextHandles = { ...storeHandlesMap };
    for (const h of res.existingHandles || []) {
      nextHandles[h.handle] = h;
    }
    const nextSkus = { ...storeSkusMap };
    for (const s of res.existingSkus || []) {
      nextSkus[s.sku] = s;
    }
    setStoreHandlesMap(nextHandles);
    setStoreSkusMap(nextSkus);

    if (preflightQueueRef.current.length > 0) {
      const nextBatch = preflightQueueRef.current.shift();
      setPreflightState((prev) => ({
        ...prev,
        doneBatches: prev.doneBatches + 1,
        checkedHandles: Object.keys(nextHandles).length,
        checkedSkus: Object.keys(nextSkus).length,
      }));
      const fd = new FormData();
      fd.append("intent", "preflight_check");
      fd.append("handles", JSON.stringify(nextBatch.handles));
      fd.append("skus", JSON.stringify(nextBatch.skus));
      preflightFetcher.submit(fd, { method: "post" });
    } else {
      setPreflightState((prev) => ({
        ...prev,
        running: false,
        doneBatches: prev.totalBatches,
        checkedHandles: Object.keys(nextHandles).length,
        checkedSkus: Object.keys(nextSkus).length,
      }));
      runAnalyze(
        activeFile,
        columnMappings,
        applyFixes,
        rowOverrides,
        nextHandles,
        nextSkus,
        sniffData
      );
      notifyToast(
        lang === "zh"
          ? `店铺查重完成：命中 ${Object.keys(nextHandles).length} 个已有 Handle`
          : `Catalog check done: ${Object.keys(nextHandles).length} existing store handles matched`
      );
    }
  }, [
    preflightFetcher.state,
    preflightFetcher.data,
    preflightState.running,
    storeHandlesMap,
    storeSkusMap,
    activeFile,
    columnMappings,
    applyFixes,
    rowOverrides,
    sniffData,
    runAnalyze,
    lang,
    notifyToast,
    preflightFetcher,
  ]);

  const handleExportChunks = async () => {
    if (!activeFile || !sniffData) return;
    try {
      const res = await runEngineTask("buildCsvChunks", activeFile, {
        encoding: sniffData.encoding,
        delimiter: sniffData.delimiter,
        columnMappings,
        rules: config,
        rowOverrides,
        applyFixes,
        maxChunkMb: config.maxChunkMb,
        excludeCriticalRows: excludeCriticalExport,
        includeUtf8Bom: config.includeUtf8Bom,
      });
      setExportedChunks(res.chunks);
      notifyToast(
        lang === "zh"
          ? `已生成 ${res.chunks.length} 个分片文件（共 ${res.exportedRows} 行）`
          : `Generated ${res.chunks.length} Handle-safe CSV chunk(s) (${res.exportedRows} rows)`
      );
    } catch (err) {
      setWorkerError(err.message);
    }
  };

  const handleDownloadChunk = (chunk) => {
    const baseName = (activeFile?.name || "catalog").replace(/\.[^.]+$/, "");
    const suffix = exportedChunks.length > 1 ? `-part${chunk.partIndex}` : "";
    const url = URL.createObjectURL(chunk.blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${baseName}-shopify-clean${suffix}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleDownloadErrorReport = async () => {
    if (!activeFile || !sniffData) return;
    const blob = await runEngineTask("buildErrorReportCsv", activeFile, {
      encoding: sniffData.encoding,
      delimiter: sniffData.delimiter,
      columnMappings,
      rules: config,
      rowOverrides,
      applyFixes,
      storeHandlesMap,
      storeSkusMap,
    });
    const baseName = (activeFile?.name || "catalog").replace(/\.[^.]+$/, "");
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${baseName}-validation-report.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const submitDirectBatch = useCallback(
    (batchIdx, directBatches, totalProducts, hasSpecsFlag, accSucc, accFail) => {
      const fd = new FormData();
      fd.append("intent", "run_direct_product_batch");
      fd.append("items", JSON.stringify(directBatches[batchIdx] || []));
      fd.append("hasSpecs", String(batchIdx === 0 && hasSpecsFlag));
      fd.append("batchIndex", String(batchIdx));
      fd.append("batchCount", String(directBatches.length));
      fd.append("totalProducts", String(totalProducts));
      fd.append("fileName", activeFile?.name || "catalog.csv");
      fd.append("accSucceeded", String(accSucc));
      fd.append("accFailed", String(accFail));
      fd.append("isFinalBatch", String(batchIdx === directBatches.length - 1));
      bulkFetcher.submit(fd, { method: "post" });
    },
    [activeFile, bulkFetcher]
  );

  const startDirectBulkImport = async () => {
    if (!activeFile || !sniffData) return;
    setBulkModalOpen(false);
    directCancelRef.current = false;
    if (directTimerRef.current) {
      clearTimeout(directTimerRef.current);
      directTimerRef.current = null;
    }

    setBulkState({
      running: true,
      mode: importMode === "direct" ? "direct" : "bulk",
      phase: "preparing",
      batches: [],
      directBatches: [],
      currentBatch: 0,
      operationId: null,
      status: "PREPARING",
      objectCount: 0,
      rootObjectCount: 0,
      hasSpecs: false,
      fallbackNotice: "",
      resultSummary: null,
      error: "",
    });

    try {
      const prepared = await runEngineTask("buildBulkBatches", activeFile, {
        encoding: sniffData.encoding,
        delimiter: sniffData.delimiter,
        columnMappings,
        rules: config,
        rowOverrides,
        defaultStatus: config.defaultStatus,
        skipInvalid: skipInvalidBulk,
      });

      if (!prepared.batches.length) {
        setBulkState((prev) => ({
          ...prev,
          running: false,
          status: "FAILED",
          error:
            lang === "zh"
              ? "没有可导入的有效商品行（请检查 Title 与 Handle 映射）。"
              : "No valid product groups found to import (check Handle & Title mappings).",
        }));
        return;
      }

      if (prepared.hasSpecs) setHasSpecDef(true);

      const allDirectItems = [];
      for (const b of prepared.batches) {
        const lines = b.jsonl.split("\n").filter(Boolean);
        for (const l of lines) {
          allDirectItems.push(JSON.parse(l));
        }
      }
      const directBatches = [];
      for (let i = 0; i < allDirectItems.length; i += 5) {
        directBatches.push(allDirectItems.slice(i, i + 5));
      }

      const useDirectNow = importMode === "direct" || prepared.totalProducts <= 25;

      if (useDirectNow) {
        setBulkState({
          running: true,
          mode: "direct",
          phase: "direct_syncing",
          batches: prepared.batches,
          directBatches,
          currentBatch: 0,
          operationId: null,
          status: "RUNNING",
          objectCount: 0,
          rootObjectCount: prepared.totalProducts,
          hasSpecs: prepared.hasSpecs,
          fallbackNotice: "",
          resultSummary: {
            totalLines: prepared.totalProducts,
            succeeded: 0,
            failed: 0,
            sampleErrors: [],
          },
          error: "",
        });
        submitDirectBatch(0, directBatches, prepared.totalProducts, prepared.hasSpecs, 0, 0);
        return;
      }

      setBulkState({
        running: true,
        mode: "bulk",
        phase: "uploading",
        batches: prepared.batches,
        directBatches,
        currentBatch: 0,
        operationId: null,
        status: "CREATED",
        objectCount: 0,
        rootObjectCount: prepared.totalProducts,
        hasSpecs: prepared.hasSpecs,
        fallbackNotice: "",
        resultSummary: null,
        error: "",
      });

      const fd = new FormData();
      fd.append("intent", "start_bulk_import");
      fd.append("jsonl", prepared.batches[0].jsonl);
      fd.append("hasSpecs", String(prepared.hasSpecs));
      fd.append("batchIndex", "0");
      fd.append("batchCount", String(prepared.batches.length));
      fd.append("productCount", String(prepared.batches[0].productCount));
      fd.append("fileName", activeFile.name);
      bulkFetcher.submit(fd, { method: "post" });
    } catch (err) {
      setBulkState((prev) => ({
        ...prev,
        running: false,
        status: "FAILED",
        error: err.message,
      }));
    }
  };

  useEffect(() => {
    if (bulkFetcher.state !== "idle" || !bulkFetcher.data) return;
    const res = bulkFetcher.data;
    if (lastHandledBulkRef.current === res) return;
    lastHandledBulkRef.current = res;

    if (res.intent === "start_bulk_import") {
      if (!res.ok) {
        setBulkState((prev) => ({
          ...prev,
          running: false,
          status: "FAILED",
          error: res.error || "Bulk operation launch failed.",
        }));
        return;
      }
      if (res.fallbackToDirect) {
        const notice =
          lang === "zh"
            ? "未检测到 Dev Dashboard 的 Bulk Mutations 权限，已自动切换为限速直连 productSet 同步。"
            : "Bulk Mutation access is not enabled in Dev Dashboard — automatically switched to paced direct productSet sync.";
        setBulkState((prev) => ({
          ...prev,
          mode: "direct",
          phase: "direct_syncing",
          currentBatch: 0,
          operationId: null,
          status: "RUNNING",
          fallbackNotice: notice,
          resultSummary: {
            totalLines: prev.rootObjectCount,
            succeeded: 0,
            failed: 0,
            sampleErrors: [],
          },
        }));
        submitDirectBatch(
          0,
          bulkState.directBatches,
          bulkState.rootObjectCount,
          bulkState.hasSpecs,
          0,
          0
        );
        return;
      }
      setBulkState((prev) => ({
        ...prev,
        phase: "polling",
        operationId: res.bulkOperation?.id || null,
        status: res.bulkOperation?.status || "CREATED",
      }));
    } else if (res.intent === "run_direct_product_batch") {
      if (!res.ok) {
        setBulkState((prev) => ({
          ...prev,
          running: false,
          phase: "done",
          status: "FAILED",
          error: res.error || "Direct productSet batch failed.",
        }));
        return;
      }

      if (res.updatedConfig) {
        setConfig(res.updatedConfig);
      }

      const prevSucc = bulkState.resultSummary?.succeeded || 0;
      const prevFail = bulkState.resultSummary?.failed || 0;
      const prevErrs = bulkState.resultSummary?.sampleErrors || [];
      const nextSucc = prevSucc + (res.batchSucceeded || 0);
      const nextFail = prevFail + (res.batchFailed || 0);
      const nextErrs = [...prevErrs, ...(res.batchErrors || [])].slice(0, 25);
      const nextIdx = (res.batchIndex ?? bulkState.currentBatch) + 1;
      const totalBatches = bulkState.directBatches.length;

      if (directCancelRef.current) {
        setBulkState((prev) => ({
          ...prev,
          running: false,
          phase: "done",
          status: "CANCELED",
          objectCount: nextSucc + nextFail,
          resultSummary: {
            totalLines: prev.rootObjectCount,
            succeeded: nextSucc,
            failed: nextFail,
            sampleErrors: nextErrs,
          },
        }));
        return;
      }

      if (nextIdx < totalBatches) {
        setBulkState((prev) => ({
          ...prev,
          currentBatch: nextIdx,
          objectCount: nextSucc + nextFail,
          resultSummary: {
            totalLines: prev.rootObjectCount,
            succeeded: nextSucc,
            failed: nextFail,
            sampleErrors: nextErrs,
          },
        }));
        directTimerRef.current = setTimeout(() => {
          submitDirectBatch(
            nextIdx,
            bulkState.directBatches,
            bulkState.rootObjectCount,
            bulkState.hasSpecs,
            nextSucc,
            nextFail
          );
        }, res.recommendedDelayMs || 120);
      } else {
        const finalStatus = nextSucc === 0 && nextFail > 0 ? "FAILED" : "COMPLETED";
        setBulkState((prev) => ({
          ...prev,
          running: false,
          phase: "done",
          status: finalStatus,
          objectCount: nextSucc + nextFail,
          resultSummary: {
            totalLines: prev.rootObjectCount,
            succeeded: nextSucc,
            failed: nextFail,
            sampleErrors: nextErrs,
          },
        }));
        if (finalStatus === "COMPLETED") {
          notifyToast(
            lang === "zh"
              ? `商品导入完成：成功 ${nextSucc} 个`
              : `Import completed: ${nextSucc} product(s) synced`
          );
        }
      }
    } else if (res.intent === "poll_bulk_status") {
      if (!res.ok) {
        setBulkState((prev) => ({
          ...prev,
          running: false,
          status: "FAILED",
          error: res.error || "Bulk status polling failed.",
        }));
        return;
      }

      const op = res.bulkOperation;
      if (res.updatedConfig) {
        setConfig(res.updatedConfig);
      }

      if (op.status === "COMPLETED") {
        const nextBatchIdx = bulkState.currentBatch + 1;
        if (nextBatchIdx < bulkState.batches.length) {
          setBulkState((prev) => ({
            ...prev,
            phase: "uploading",
            currentBatch: nextBatchIdx,
            operationId: null,
            status: "CREATED",
            objectCount: Number(op.objectCount || 0),
          }));
          const nextBatch = bulkState.batches[nextBatchIdx];
          const fd = new FormData();
          fd.append("intent", "start_bulk_import");
          fd.append("jsonl", nextBatch.jsonl);
          fd.append("hasSpecs", "false");
          fd.append("batchIndex", String(nextBatchIdx));
          fd.append("batchCount", String(bulkState.batches.length));
          fd.append("productCount", String(nextBatch.productCount));
          fd.append("fileName", activeFile?.name || "catalog.csv");
          bulkFetcher.submit(fd, { method: "post" });
        } else {
          setBulkState((prev) => ({
            ...prev,
            running: false,
            phase: "done",
            status: "COMPLETED",
            objectCount: Number(op.objectCount || 0),
            resultSummary: res.resultSummary || null,
          }));
          notifyToast(
            lang === "zh" ? "Shopify 批量导入已完成！" : "Shopify catalog import completed!"
          );
        }
      } else if (op.status === "FAILED" || op.status === "CANCELED" || op.status === "EXPIRED") {
        setBulkState((prev) => ({
          ...prev,
          running: false,
          phase: "done",
          status: op.status,
          error: op.errorCode ? `Shopify Bulk errorCode: ${op.errorCode}` : "",
          resultSummary: res.resultSummary || null,
        }));
      } else {
        setBulkState((prev) => ({
          ...prev,
          status: op.status,
          objectCount: Number(op.objectCount || 0),
        }));
      }
    } else if (res.intent === "cancel_bulk_operation") {
      if (res.ok) {
        setBulkState((prev) => ({
          ...prev,
          running: false,
          status: res.bulkOperation?.status || "CANCELING",
        }));
      }
    }
  }, [
    bulkFetcher.state,
    bulkFetcher.data,
    bulkState.currentBatch,
    bulkState.batches,
    bulkState.directBatches,
    bulkState.rootObjectCount,
    bulkState.hasSpecs,
    bulkState.resultSummary,
    activeFile,
    lang,
    notifyToast,
    bulkFetcher,
    submitDirectBatch,
  ]);

  useEffect(() => {
    if (!bulkState.running || bulkState.phase !== "polling" || !bulkState.operationId) {
      return undefined;
    }
    if (bulkFetcher.state !== "idle") return undefined;

    const timer = setTimeout(() => {
      const fd = new FormData();
      fd.append("intent", "poll_bulk_status");
      fd.append("operationId", bulkState.operationId);
      fd.append("fileName", activeFile?.name || "catalog.csv");
      fd.append("batchIndex", String(bulkState.currentBatch));
      fd.append("batchCount", String(bulkState.batches.length || 1));
      fd.append(
        "productCount",
        String(bulkState.batches[bulkState.currentBatch]?.productCount || 0)
      );
      fd.append("recordHistory", "true");
      bulkFetcher.submit(fd, { method: "post" });
    }, 2500);

    return () => clearTimeout(timer);
  }, [
    bulkState.running,
    bulkState.phase,
    bulkState.operationId,
    bulkState.currentBatch,
    bulkState.batches,
    bulkFetcher,
    activeFile,
  ]);

  const filteredIssues = useMemo(() => {
    const list = analysis?.issues || [];
    if (issueFilter === "critical") return list.filter((i) => i.severity === "critical");
    if (issueFilter === "warning") return list.filter((i) => i.severity === "warning");
    if (issueFilter === "fixable") return list.filter((i) => i.autoFixable);
    if (issueFilter === "store") {
      return list.filter(
        (i) => i.code === "STORE_SKU_CONFLICT" || i.code === "STORE_HANDLE_EXISTS"
      );
    }
    return list;
  }, [analysis, issueFilter]);

  const ISSUES_PER_PAGE = 25;
  const pagedIssues = useMemo(() => {
    const start = (issuePage - 1) * ISSUES_PER_PAGE;
    return filteredIssues.slice(start, start + ISSUES_PER_PAGE);
  }, [filteredIssues, issuePage]);

  const PREVIEW_PER_PAGE = 25;
  const pagedPreview = useMemo(() => {
    const rows = analysis?.previewRows || [];
    const start = (previewPage - 1) * PREVIEW_PER_PAGE;
    return rows.slice(start, start + PREVIEW_PER_PAGE);
  }, [analysis, previewPage]);

  const mappedSpecColumns = useMemo(
    () => columnMappings.filter((m) => m.targetField === "__SPEC__"),
    [columnMappings]
  );

  const themeEditorUrl = `https://${shop}/admin/themes/current/editor?template=product`;

  const fieldOptions = useMemo(
    () =>
      SHOPIFY_FIELDS.map((f) => ({
        value: f.value,
        label: lang === "zh" ? f.labelZh : f.labelEn,
      })),
    [lang]
  );

  const tabs = [
    { id: "upload", content: t.tabUpload },
    {
      id: "validate",
      content: `${t.tabValidate}${
        analysis ? ` (${analysis.criticalCount + analysis.warningCount})` : ""
      }`,
    },
    { id: "preview", content: t.tabPreview },
    { id: "export", content: t.tabExport },
    { id: "history", content: t.tabHistory },
  ];

  const applyPreset = (presetId) => {
    const found = config.presets.find((p) => p.id === presetId);
    if (!found) return;
    setColumnMappings((prev) =>
      prev.map((m) => {
        const saved = found.map[m.rawHeader];
        if (!saved) return m;
        return {
          ...m,
          targetField: saved.targetField,
          specLabel: saved.specLabel || "",
          confidence: "preset",
        };
      })
    );
    notifyToast(lang === "zh" ? `已套用模板：${found.name}` : `Applied preset: ${found.name}`);
  };

  const handleSavePreset = () => {
    const name = presetName.trim();
    if (!name || columnMappings.length === 0) return;
    const map = {};
    for (const m of columnMappings) {
      map[m.rawHeader] = { targetField: m.targetField, specLabel: m.specLabel || "" };
    }
    const nextPresets = [
      { id: `${Date.now()}`, name, map },
      ...config.presets.filter((p) => p.name !== name),
    ].slice(0, 12);
    persistConfig({ ...config, presets: nextPresets });
    setPresetName("");
  };

  const handleOpenEditIssue = (issue) => {
    setEditingIssue(issue);
    setEditFieldValue(
      issue.autoFixable && issue.fixPreview && !issue.fixPreview.includes(" ")
        ? issue.fixPreview
        : issue.rawValue === "(empty)"
          ? ""
          : issue.rawValue
    );
  };

  const handleSaveInlineFix = async () => {
    if (!editingIssue) return;
    const colKey =
      editingIssue.column === "Option Values"
        ? "Option1 Value"
        : editingIssue.column === "Text Fields"
          ? "Title"
          : editingIssue.column;

    const nextOverrides = {
      ...rowOverrides,
      [editingIssue.rowNumber]: {
        ...(rowOverrides[editingIssue.rowNumber] || {}),
        [colKey]: editFieldValue,
      },
    };
    setRowOverrides(nextOverrides);
    setEditingIssue(null);
    await runAnalyze(
      activeFile,
      columnMappings,
      applyFixes,
      nextOverrides,
      storeHandlesMap,
      storeSkusMap,
      sniffData
    );
    notifyToast(
      lang === "zh"
        ? `第 ${editingIssue.rowNumber} 行修复已应用`
        : `Updated row ${editingIssue.rowNumber}`
    );
  };

  return (
    <Page
      title={t.pageTitle}
      subtitle={`${t.pageSubtitle} · ${shopName} (${currencyCode})`}
      primaryAction={{
        content: configFetcher.state === "submitting" ? t.savingBtn : t.saveDefaultsBtn,
        onAction: () => persistConfig(config),
        loading: configFetcher.state === "submitting",
      }}
      secondaryActions={[
        {
          content: lang === "en" ? "切换到中文" : "Switch to English",
          onAction: () => {
            const nextLang = lang === "en" ? "zh" : "en";
            setConfig((prev) => ({ ...prev, language: nextLang }));
          },
        },
        {
          content: t.themeEditorBtn,
          url: themeEditorUrl,
          external: true,
        },
      ]}
    >
      <BlockStack gap="400">
        {workerError && (
          <Banner tone="critical" onDismiss={() => setWorkerError("")}>
            <p>{workerError}</p>
          </Banner>
        )}

        {workerProgress.active && (
          <Card>
            <BlockStack gap="200">
              <InlineStack align="space-between">
                <Text as="span" variant="bodyMd" fontWeight="semibold">
                  {lang === "zh"
                    ? `流式引擎处理中 (${workerProgress.phase})... 已扫描 ${workerProgress.rowsDone.toLocaleString()} 行`
                    : `Streaming Worker (${workerProgress.phase})... ${workerProgress.rowsDone.toLocaleString()} rows processed`}
                </Text>
                <Text as="span" variant="bodyMd">
                  {workerProgress.percent}%
                </Text>
              </InlineStack>
              <ProgressBar progress={workerProgress.percent} size="small" />
            </BlockStack>
          </Card>
        )}

        <InlineGrid columns={{ xs: 2, sm: 3, md: 6 }} gap="300">
          <Card>
            <BlockStack gap="100">
              <Text as="span" variant="bodySm" tone="subdued">
                {t.statRows}
              </Text>
              <Text as="p" variant="headingLg">
                {analysis ? analysis.totalRows.toLocaleString() : sniffData ? `~${sniffData.estimatedRows.toLocaleString()}` : "0"}
              </Text>
            </BlockStack>
          </Card>
          <Card>
            <BlockStack gap="100">
              <Text as="span" variant="bodySm" tone="subdued">
                {t.statProducts}
              </Text>
              <Text as="p" variant="headingLg">
                {analysis ? analysis.productCount.toLocaleString() : "0"}
              </Text>
            </BlockStack>
          </Card>
          <Card>
            <BlockStack gap="100">
              <Text as="span" variant="bodySm" tone="subdued">
                {t.statCritical}
              </Text>
              <Text
                as="p"
                variant="headingLg"
                tone={analysis?.criticalCount > 0 ? "critical" : "success"}
              >
                {analysis ? analysis.criticalCount.toLocaleString() : "0"}
              </Text>
            </BlockStack>
          </Card>
          <Card>
            <BlockStack gap="100">
              <Text as="span" variant="bodySm" tone="subdued">
                {t.statWarnings}
              </Text>
              <Text
                as="p"
                variant="headingLg"
                tone={analysis?.warningCount > 0 ? "caution" : "subdued"}
              >
                {analysis ? analysis.warningCount.toLocaleString() : "0"}
              </Text>
            </BlockStack>
          </Card>
          <Card>
            <BlockStack gap="100">
              <Text as="span" variant="bodySm" tone="subdued">
                {t.statAutoFixable}
              </Text>
              <Text as="p" variant="headingLg" tone="success">
                {analysis
                  ? applyFixes
                    ? `${analysis.fixedCountTotal.toLocaleString()} fixed`
                    : analysis.autoFixableCount.toLocaleString()
                  : "0"}
              </Text>
            </BlockStack>
          </Card>
          <Card>
            <BlockStack gap="100">
              <Text as="span" variant="bodySm" tone="subdued">
                {t.statStoreCatalog}
              </Text>
              <Text as="p" variant="headingLg">
                {productsCount.toLocaleString()}
              </Text>
            </BlockStack>
          </Card>
        </InlineGrid>

        <Card padding="0">
          <Tabs tabs={tabs} selected={selectedTab} onSelect={setSelectedTab}>
            <Box padding="400">
              {selectedTab === 0 && (
                <BlockStack gap="400">
                  <BlockStack gap="100">
                    <Text as="h2" variant="headingMd">
                      {t.uploadHeading}
                    </Text>
                    <Text as="p" variant="bodySm" tone="subdued">
                      {t.uploadHint}
                    </Text>
                  </BlockStack>

                  <DropZone
                    accept=".csv,.tsv,.txt"
                    type="file"
                    allowMultiple={false}
                    onDrop={handleDropZoneDrop}
                  >
                    {activeFile ? (
                      <Box padding="400">
                        <InlineStack align="space-between" blockAlign="center" wrap>
                          <BlockStack gap="100">
                            <InlineStack gap="200" blockAlign="center">
                              <Text as="span" variant="headingSm">
                                {activeFile.name}
                              </Text>
                              <Badge tone="info">{formatBytes(activeFile.size)}</Badge>
                              {sniffData && (
                                <Badge tone="success">{sniffData.encodingLabel}</Badge>
                              )}
                              {sniffData && sniffData.fileSize > 14.5 * 1024 * 1024 && (
                                <Badge tone="warning">{"> 15 MB · Needs Split"}</Badge>
                              )}
                            </InlineStack>
                            <Text as="p" variant="bodySm" tone="subdued">
                              {sniffData
                                ? `${sniffData.headers.length} columns · ~${sniffData.estimatedRows.toLocaleString()} estimated rows`
                                : "Sniffing file..."}
                            </Text>
                          </BlockStack>
                          <Button
                            onClick={() => {
                              setActiveFile(null);
                              setSniffData(null);
                              setAnalysis(null);
                              setExportedChunks([]);
                              setColumnMappings([]);
                              setRowOverrides({});
                              setStoreHandlesMap({});
                              setStoreSkusMap({});
                              setApplyFixes(false);
                            }}
                            tone="critical"
                            variant="plain"
                          >
                            {lang === "zh" ? "清除文件" : "Remove"}
                          </Button>
                        </InlineStack>
                      </Box>
                    ) : (
                      <DropZone.FileUpload actionTitle={t.dropTitle} actionHint={t.dropSub} />
                    )}
                  </DropZone>

                  <InlineStack gap="300" wrap>
                    <Button onClick={() => handleFileSelected(buildSampleDirtyCsvFile())}>
                      {t.loadSampleBtn}
                    </Button>
                    <Button onClick={() => handleFileSelected(buildStressTestCsvFile(25000))}>
                      {t.generateStressBtn}
                    </Button>
                    <Button
                      variant={hasSpecDef ? "secondary" : "primary"}
                      disabled={configFetcher.state === "submitting"}
                      onClick={() => {
                        const fd = new FormData();
                        fd.append("intent", "ensure_spec_definition");
                        configFetcher.submit(fd, { method: "post" });
                      }}
                    >
                      {hasSpecDef ? `✓ ${t.specDefReady}` : t.specDefBtn}
                    </Button>
                  </InlineStack>

                  {sniffData && (
                    <>
                      <Divider />
                      <InlineGrid columns={{ xs: 1, sm: 3 }} gap="300" alignItems="end">
                        <Select
                          label={t.encodingLabel}
                          options={[
                            { label: `Auto (${sniffData.encodingLabel})`, value: "auto" },
                            { label: "UTF-8", value: "utf-8" },
                            { label: "GBK / GB18030 (Chinese Excel/ERP)", value: "gb18030" },
                            { label: "Windows-1252 (Latin-1)", value: "windows-1252" },
                            { label: "UTF-16 LE", value: "utf-16le" },
                          ]}
                          value={encodingOverride}
                          onChange={setEncodingOverride}
                        />
                        <Select
                          label={t.delimiterLabel}
                          options={[
                            {
                              label: `Auto (${sniffData.delimiter === "\t" ? "TAB" : sniffData.delimiter})`,
                              value: "auto",
                            },
                            { label: "Comma (,)", value: "," },
                            { label: "Semicolon (;)", value: ";" },
                            { label: "Tab (\\t)", value: "\t" },
                            { label: "Pipe (|)", value: "|" },
                          ]}
                          value={delimiterOverride}
                          onChange={setDelimiterOverride}
                        />
                        <Button
                          onClick={async () => {
                            const s = await runSniff(
                              activeFile,
                              encodingOverride,
                              delimiterOverride
                            );
                            if (s) {
                              await runAnalyze(
                                activeFile,
                                s.columnMappings,
                                applyFixes,
                                rowOverrides,
                                storeHandlesMap,
                                storeSkusMap,
                                s
                              );
                            }
                          }}
                        >
                          {t.reSniffBtn}
                        </Button>
                      </InlineGrid>

                      <Divider />

                      <InlineStack align="space-between" blockAlign="center" wrap>
                        <BlockStack gap="100">
                          <Text as="h3" variant="headingMd">
                            {t.mappingHeading}
                          </Text>
                          <Text as="p" variant="bodySm" tone="subdued">
                            {t.mappingHelp}
                          </Text>
                        </BlockStack>
                        <Button
                          variant="primary"
                          onClick={async () => {
                            await runAnalyze(
                              activeFile,
                              columnMappings,
                              applyFixes,
                              rowOverrides,
                              storeHandlesMap,
                              storeSkusMap,
                              sniffData
                            );
                            setSelectedTab(1);
                          }}
                        >
                          {t.runAnalysisBtn}
                        </Button>
                      </InlineStack>

                      {config.presets.length > 0 && (
                        <Select
                          label={t.applyPresetLabel}
                          options={[
                            { label: "-- Choose saved preset --", value: "" },
                            ...config.presets.map((p) => ({ label: p.name, value: p.id })),
                          ]}
                          value=""
                          onChange={(val) => val && applyPreset(val)}
                        />
                      )}

                      <DataTable
                        columnContentTypes={["text", "text", "text", "text"]}
                        headings={[
                          lang === "zh" ? "原始表头" : "Source CSV Header",
                          lang === "zh" ? "样例值" : "Sample Values",
                          lang === "zh" ? "映射到 Shopify 字段" : "Target Shopify Field",
                          lang === "zh" ? "匹配状态 / 规格名" : "Match / Spec Label",
                        ]}
                        rows={columnMappings.map((m) => [
                          <Text key={`h-${m.index}`} as="span" fontWeight="semibold">
                            {m.rawHeader || `(Col ${m.index + 1})`}
                          </Text>,
                          <Text key={`s-${m.index}`} as="span" variant="bodySm" tone="subdued">
                            {m.samples.join(" | ") || "—"}
                          </Text>,
                          <Select
                            key={`sel-${m.index}`}
                            label={`Map ${m.rawHeader}`}
                            labelHidden
                            options={fieldOptions}
                            value={m.targetField}
                            onChange={(val) => handleMappingChange(m.index, val)}
                          />,
                          m.targetField === "__SPEC__" ? (
                            <TextField
                              key={`sp-${m.index}`}
                              label="Spec Label"
                              labelHidden
                              value={m.specLabel}
                              onChange={(val) => handleSpecLabelChange(m.index, val)}
                              autoComplete="off"
                            />
                          ) : (
                            <Badge
                              key={`b-${m.index}`}
                              tone={
                                m.targetField === "__IGNORE__"
                                  ? undefined
                                  : m.confidence === "exact"
                                    ? "success"
                                    : "info"
                              }
                            >
                              {m.targetField === "__IGNORE__" ? "ignored" : m.confidence}
                            </Badge>
                          ),
                        ])}
                      />

                      <InlineGrid columns={{ xs: 1, sm: 2 }} gap="300" alignItems="end">
                        <TextField
                          label={t.presetNameLabel}
                          value={presetName}
                          onChange={setPresetName}
                          placeholder="e.g. 1688 Supplier Feed v2"
                          autoComplete="off"
                        />
                        <Button
                          disabled={!presetName.trim()}
                          onClick={handleSavePreset}
                        >
                          {t.savePresetBtn}
                        </Button>
                      </InlineGrid>
                    </>
                  )}
                </BlockStack>
              )}

              {selectedTab === 1 && (
                <BlockStack gap="400">
                  {!analysis ? (
                    <EmptyState
                      heading={t.noFileTitle}
                      action={{
                        content: t.loadSampleBtn,
                        onAction: () => handleFileSelected(buildSampleDirtyCsvFile()),
                      }}
                    >
                      <p>{t.noFileDesc}</p>
                    </EmptyState>
                  ) : (
                    <>
                      <InlineStack align="space-between" blockAlign="center" wrap gap="300">
                        <ButtonGroup>
                          <Button
                            variant="primary"
                            disabled={applyFixes && analysis.autoFixableCount === 0}
                            onClick={async () => {
                              setApplyFixes(true);
                              await runAnalyze(
                                activeFile,
                                columnMappings,
                                true,
                                rowOverrides,
                                storeHandlesMap,
                                storeSkusMap,
                                sniffData
                              );
                              notifyToast(
                                lang === "zh"
                                  ? "已应用全量自动修复规则"
                                  : "Batch auto-repair rules applied"
                              );
                            }}
                          >
                            {t.autoFixAllBtn}
                          </Button>
                          {applyFixes && (
                            <Button
                              onClick={async () => {
                                setApplyFixes(false);
                                await runAnalyze(
                                  activeFile,
                                  columnMappings,
                                  false,
                                  rowOverrides,
                                  storeHandlesMap,
                                  storeSkusMap,
                                  sniffData
                                );
                              }}
                            >
                              {t.resetFixesBtn}
                            </Button>
                          )}
                          <Button
                            loading={preflightState.running}
                            onClick={startPreflightCheck}
                          >
                            {preflightState.running ? t.preflightRunning : t.preflightBtn}
                          </Button>
                          <Button
                            onClick={() =>
                              runAnalyze(
                                activeFile,
                                columnMappings,
                                applyFixes,
                                rowOverrides,
                                storeHandlesMap,
                                storeSkusMap,
                                sniffData
                              )
                            }
                          >
                            {t.recheckBtn}
                          </Button>
                        </ButtonGroup>

                        <Button onClick={handleDownloadErrorReport}>
                          {t.exportErrorsBtn}
                        </Button>
                      </InlineStack>

                      {preflightState.running && (
                        <Banner tone="info">
                          <InlineStack gap="200" blockAlign="center">
                            <Spinner size="small" />
                            <span>
                              {lang === "zh"
                                ? `正在连接 Shopify Admin GraphQL 校验 Handle 与 SKU 冲突：批次 ${preflightState.doneBatches + 1} / ${preflightState.totalBatches}`
                                : `Querying Shopify Admin GraphQL for Handle & SKU collisions: batch ${preflightState.doneBatches + 1} / ${preflightState.totalBatches}`}
                            </span>
                          </InlineStack>
                        </Banner>
                      )}

                      {applyFixes && (
                        <Banner tone="success">
                          <p>
                            {lang === "zh"
                              ? `已自动修复 ${analysis.fixedCountTotal.toLocaleString()} 处格式/编码/Handle/货币符号/图片协议/规格名问题。`
                              : `Auto-repaired ${analysis.fixedCountTotal.toLocaleString()} issues across Handle slugs, prices, booleans, statuses, HTTPS URLs, and option names.`}
                          </p>
                        </Banner>
                      )}

                      {Object.keys(analysis.summaryByCode).length > 0 && (
                        <InlineStack gap="200" wrap>
                          {Object.entries(analysis.summaryByCode).map(([code, cnt]) => (
                            <Tag key={code}>
                              {code}: {cnt.toLocaleString()}
                            </Tag>
                          ))}
                        </InlineStack>
                      )}

                      <InlineStack align="space-between" blockAlign="center" wrap>
                        <Text as="h3" variant="headingMd">
                          {t.issuesHeading} ({filteredIssues.length.toLocaleString()}
                          {analysis.issuesTruncated ? "+" : ""})
                        </Text>
                        <Select
                          label="Filter issues"
                          labelHidden
                          options={[
                            { label: t.allSeverity, value: "all" },
                            { label: t.criticalOnly, value: "critical" },
                            { label: t.warningsOnly, value: "warning" },
                            { label: t.fixableOnly, value: "fixable" },
                            { label: t.storeConflictsOnly, value: "store" },
                          ]}
                          value={issueFilter}
                          onChange={(val) => {
                            setIssueFilter(val);
                            setIssuePage(1);
                          }}
                        />
                      </InlineStack>

                      {filteredIssues.length === 0 ? (
                        <Banner tone="success">
                          <p>
                            {lang === "zh"
                              ? "太棒了！当前过滤条件下没有未解决的问题，可以直接进入导出或直导入。"
                              : "Clean pass! No unresolved issues under the current filter — ready for split export or direct Bulk Import."}
                          </p>
                        </Banner>
                      ) : (
                        <>
                          <IndexTable
                            resourceName={{ singular: "issue", plural: "issues" }}
                            itemCount={pagedIssues.length}
                            selectable={false}
                            headings={[
                              { title: "Row" },
                              { title: "Severity" },
                              { title: "Handle / SKU" },
                              { title: "Rule & Column" },
                              { title: "Raw Value" },
                              { title: "Fix / Action" },
                            ]}
                          >
                            {pagedIssues.map((iss, idx) => (
                              <IndexTable.Row id={iss.id} key={iss.id} position={idx}>
                                <IndexTable.Cell>#{iss.rowNumber}</IndexTable.Cell>
                                <IndexTable.Cell>
                                  <Badge
                                    tone={iss.severity === "critical" ? "critical" : "warning"}
                                  >
                                    {iss.severity}
                                  </Badge>
                                </IndexTable.Cell>
                                <IndexTable.Cell>
                                  <BlockStack gap="100">
                                    <Text as="span" variant="bodySm" fontWeight="semibold">
                                      {iss.handle || "—"}
                                    </Text>
                                    {iss.sku && (
                                      <Text as="span" variant="bodySm" tone="subdued">
                                        SKU: {iss.sku}
                                      </Text>
                                    )}
                                  </BlockStack>
                                </IndexTable.Cell>
                                <IndexTable.Cell>
                                  <BlockStack gap="100">
                                    <Text as="span" variant="bodySm" fontWeight="semibold">
                                      {iss.code}
                                    </Text>
                                    <Text as="span" variant="bodySm" tone="subdued">
                                      {iss.column}
                                    </Text>
                                  </BlockStack>
                                </IndexTable.Cell>
                                <IndexTable.Cell>
                                  <Text as="span" variant="bodySm">
                                    {String(iss.rawValue).slice(0, 48)}
                                  </Text>
                                </IndexTable.Cell>
                                <IndexTable.Cell>
                                  <InlineStack gap="200" blockAlign="center" wrap>
                                    <Text as="span" variant="bodySm" tone="subdued">
                                      {String(iss.fixPreview).slice(0, 48)}
                                    </Text>
                                    {![
                                      "STORE_HANDLE_EXISTS",
                                      "STORE_SKU_CONFLICT",
                                      "MALFORMED_CSV_QUOTES",
                                      "COLUMN_COUNT_MISMATCH",
                                      "TOO_MANY_VARIANTS",
                                    ].includes(iss.code) && (
                                      <Button
                                        size="slim"
                                        onClick={() => handleOpenEditIssue(iss)}
                                      >
                                        {t.editRowAction}
                                      </Button>
                                    )}
                                  </InlineStack>
                                </IndexTable.Cell>
                              </IndexTable.Row>
                            ))}
                          </IndexTable>

                          <InlineStack align="center">
                            <Pagination
                              hasPrevious={issuePage > 1}
                              onPrevious={() => setIssuePage((p) => Math.max(1, p - 1))}
                              hasNext={issuePage * ISSUES_PER_PAGE < filteredIssues.length}
                              onNext={() => setIssuePage((p) => p + 1)}
                            />
                          </InlineStack>
                        </>
                      )}
                    </>
                  )}
                </BlockStack>
              )}

              {selectedTab === 2 && (
                <BlockStack gap="400">
                  {!analysis ? (
                    <EmptyState heading={t.noFileTitle}>
                      <p>{t.noFileDesc}</p>
                    </EmptyState>
                  ) : (
                    <>
                      <InlineStack align="space-between" blockAlign="center">
                        <Text as="h3" variant="headingMd">
                          {lang === "zh"
                            ? `清洗后数据预览（前 ${analysis.previewRows.length.toLocaleString()} 行）`
                            : `Normalized Catalog Preview (first ${analysis.previewRows.length.toLocaleString()} rows)`}
                        </Text>
                        <Badge tone={applyFixes ? "success" : "info"}>
                          {applyFixes
                            ? lang === "zh"
                              ? "已应用修复规则"
                              : "Auto-Fixes Active"
                            : lang === "zh"
                              ? "原始映射视图"
                              : "Raw Audit View"}
                        </Badge>
                      </InlineStack>

                      <DataTable
                        columnContentTypes={[
                          "numeric",
                          "text",
                          "text",
                          "text",
                          "text",
                          "text",
                          "text",
                          "text",
                        ]}
                        headings={[
                          "Row",
                          "Handle",
                          "Title",
                          "SKU",
                          "Price",
                          "Qty",
                          "Specs",
                          "Status",
                        ]}
                        rows={pagedPreview.map((r) => [
                          r.rowNumber,
                          r.handle || "—",
                          (r.title || "—").slice(0, 36),
                          r.sku || "—",
                          r.price || "—",
                          r.qty || "—",
                          r.specsCount > 0 ? `${r.specsCount} attrs` : "—",
                          <Badge
                            key={`st-${r.rowNumber}`}
                            tone={r.issueCount > 0 ? "warning" : "success"}
                          >
                            {r.status || (r.issueCount > 0 ? `${r.issueCount} issue(s)` : "clean")}
                          </Badge>,
                        ])}
                      />

                      <InlineStack align="center">
                        <Pagination
                          hasPrevious={previewPage > 1}
                          onPrevious={() => setPreviewPage((p) => Math.max(1, p - 1))}
                          hasNext={previewPage * PREVIEW_PER_PAGE < analysis.previewRows.length}
                          onNext={() => setPreviewPage((p) => p + 1)}
                        />
                      </InlineStack>
                    </>
                  )}
                </BlockStack>
              )}

              {selectedTab === 3 && (
                <BlockStack gap="400">
                  {!analysis ? (
                    <EmptyState heading={t.noFileTitle}>
                      <p>{t.noFileDesc}</p>
                    </EmptyState>
                  ) : (
                    <Layout>
                      <Layout.Section>
                        <Card>
                          <BlockStack gap="300">
                            <Text as="h3" variant="headingMd">
                              {lang === "zh"
                                ? "方式 A：按 15MB 商品边界无损分片导出 CSV"
                                : "Option A: Export 15 MB-Safe Handle-Boundary CSV Chunks"}
                            </Text>
                            <Text as="p" variant="bodySm" tone="subdued">
                              {lang === "zh"
                                ? "Shopify 原生 CSV 导入限制单文件最大 15 MB。此导出器会在确保同一个商品（Handle）的所有变体与图片不被拆散的前提下，自动切割为多个低于限制的纯 UTF-8 CSV 文件。"
                                : "Shopify native CSV import rejects files over 15 MB. Our chunked exporter splits strictly at Handle boundaries so no multi-variant product is ever cut across two files."}
                            </Text>

                            <RangeSlider
                              label={
                                lang === "zh"
                                  ? `分片体积上限：${config.maxChunkMb} MB`
                                  : `Max chunk size: ${config.maxChunkMb} MB`
                              }
                              min={2}
                              max={14}
                              step={1}
                              value={config.maxChunkMb}
                              onChange={(val) =>
                                setConfig((prev) => ({ ...prev, maxChunkMb: Number(val) }))
                              }
                              output
                            />

                            <Checkbox
                              label={t.excludeInvalidExportLabel}
                              checked={excludeCriticalExport}
                              onChange={setExcludeCriticalExport}
                            />

                            <Checkbox
                              label={
                                lang === "zh"
                                  ? "为导出文件添加 UTF-8 BOM（方便 Windows Excel 直接打开不乱码）"
                                  : "Include UTF-8 BOM (prevents mojibake when re-opened in Excel)"
                              }
                              checked={config.includeUtf8Bom}
                              onChange={(val) =>
                                setConfig((prev) => ({ ...prev, includeUtf8Bom: val }))
                              }
                            />

                            <Button variant="primary" onClick={handleExportChunks}>
                              {t.exportChunksBtn}
                            </Button>

                            {exportedChunks.length > 0 && (
                              <BlockStack gap="200">
                                <Divider />
                                {exportedChunks.map((ch) => (
                                  <InlineStack
                                    key={ch.partIndex}
                                    align="space-between"
                                    blockAlign="center"
                                  >
                                    <Text as="span" variant="bodyMd">
                                      Part {ch.partIndex} · {ch.productCount.toLocaleString()}{" "}
                                      products · {ch.rowCount.toLocaleString()} rows (
                                      {formatBytes(ch.byteSize)})
                                    </Text>
                                    <Button
                                      size="slim"
                                      onClick={() => handleDownloadChunk(ch)}
                                    >
                                      {lang === "zh" ? "下载分片" : "Download CSV"}
                                    </Button>
                                  </InlineStack>
                                ))}
                              </BlockStack>
                            )}
                          </BlockStack>
                        </Card>
                      </Layout.Section>

                      <Layout.Section variant="oneThird">
                        <Card>
                          <BlockStack gap="300">
                            <Text as="h3" variant="headingMd">
                              {lang === "zh"
                                ? "方式 B：直导入 Shopify 店铺"
                                : "Option B: Direct Import to Shopify"}
                            </Text>
                            <Text as="p" variant="bodySm" tone="subdued">
                              {lang === "zh"
                                ? "无需手动上传 CSV。自动选用最稳妥引擎（小批量或未启用 Bulk 权限时使用限速 productSet 同步，大批量优先 Bulk API），并写入 $app.spec_matrix 供前台规格表展示。"
                                : "Skips manual CSV upload. Automatically uses paced GraphQL productSet batches (or Bulk API for large catalogs when enabled), syncing products, variants, images, and $app.spec_matrix storefront specs."}
                            </Text>

                            {mappedSpecColumns.length > 0 && (
                              <Banner tone="info">
                                <p>
                                  {lang === "zh"
                                    ? `已映射 ${mappedSpecColumns.length} 个规格字段（${mappedSpecColumns.map((s) => s.specLabel).join("、")}），直导入后将在前台「Product Spec & Compliance」Block 中自动显示。`
                                    : `${mappedSpecColumns.length} spec field(s) mapped (${mappedSpecColumns.map((s) => s.specLabel).join(", ")}) — ready for storefront Product Spec & Compliance block.`}
                                </p>
                              </Banner>
                            )}

                            <Select
                              label={
                                lang === "zh"
                                  ? "同步引擎"
                                  : "Import engine"
                              }
                              options={[
                                {
                                  label:
                                    lang === "zh"
                                      ? "智能自动（大批量 Bulk + 自动降级直连同步）"
                                      : "Auto (Bulk API + Direct Sync fallback)",
                                  value: "auto",
                                },
                                {
                                  label:
                                    lang === "zh"
                                      ? "限速直连同步（无需 Dev Dashboard Bulk 权限）"
                                      : "Direct Paced Sync (no Bulk permission needed)",
                                  value: "direct",
                                },
                              ]}
                              value={importMode}
                              onChange={setImportMode}
                            />

                            <Select
                              label={
                                lang === "zh"
                                  ? "缺省 Status 时的默认商品状态"
                                  : "Default status when Status column is empty"
                              }
                              options={[
                                { label: "DRAFT (Recommended for review)", value: "DRAFT" },
                                { label: "ACTIVE (Publish immediately)", value: "ACTIVE" },
                                { label: "ARCHIVED", value: "ARCHIVED" },
                              ]}
                              value={config.defaultStatus}
                              onChange={(val) =>
                                setConfig((prev) => ({ ...prev, defaultStatus: val }))
                              }
                            />

                            <Button
                              variant="primary"
                              disabled={bulkState.running}
                              onClick={() => setBulkModalOpen(true)}
                            >
                              {bulkState.running ? "Import Running..." : t.startBulkBtn}
                            </Button>

                            {bulkState.fallbackNotice && (
                              <Banner tone="info">
                                <p>{bulkState.fallbackNotice}</p>
                              </Banner>
                            )}

                            {(bulkState.running || bulkState.status) && (
                              <Box
                                padding="300"
                                background="bg-surface-secondary"
                                borderRadius="200"
                              >
                                <BlockStack gap="200">
                                  <InlineStack align="space-between">
                                    <Text as="span" variant="bodySm" fontWeight="semibold">
                                      {bulkState.mode === "direct"
                                        ? `Direct Batch ${bulkState.currentBatch + 1} / ${Math.max(1, bulkState.directBatches.length)}`
                                        : `Bulk Batch ${bulkState.currentBatch + 1} / ${Math.max(1, bulkState.batches.length)}`}
                                    </Text>
                                    <Badge
                                      tone={
                                        bulkState.status === "COMPLETED"
                                          ? "success"
                                          : bulkState.status === "FAILED"
                                            ? "critical"
                                            : "info"
                                      }
                                    >
                                      {bulkState.status}
                                    </Badge>
                                  </InlineStack>
                                  {bulkState.mode === "direct" && bulkState.rootObjectCount > 0 && (
                                    <ProgressBar
                                      progress={Math.min(
                                        100,
                                        Math.round(
                                          (bulkState.objectCount / bulkState.rootObjectCount) * 100
                                        )
                                      )}
                                      size="small"
                                    />
                                  )}
                                  <Text as="p" variant="bodySm">
                                    Processed products: {bulkState.objectCount.toLocaleString()}
                                    {bulkState.mode === "direct" && bulkState.rootObjectCount > 0
                                      ? ` / ${bulkState.rootObjectCount.toLocaleString()}`
                                      : ""}
                                  </Text>
                                  {bulkState.resultSummary && (
                                    <Text as="p" variant="bodySm">
                                      Result: {bulkState.resultSummary.succeeded} succeeded,{" "}
                                      {bulkState.resultSummary.failed} failed
                                    </Text>
                                  )}
                                  {bulkState.resultSummary?.sampleErrors?.length > 0 && (
                                    <BlockStack gap="100">
                                      {bulkState.resultSummary.sampleErrors
                                        .slice(0, 5)
                                        .map((e, i) => (
                                          <Text
                                            key={`be-${i}`}
                                            as="p"
                                            variant="bodySm"
                                            tone="critical"
                                            breakWord
                                          >
                                            {e.message}
                                          </Text>
                                        ))}
                                    </BlockStack>
                                  )}
                                  {bulkState.error && (
                                    <Text as="p" variant="bodySm" tone="critical" breakWord>
                                      {bulkState.error}
                                    </Text>
                                  )}
                                  {bulkState.running &&
                                    (bulkState.mode === "direct" || bulkState.operationId) && (
                                      <Button
                                        tone="critical"
                                        size="slim"
                                        onClick={() => {
                                          if (bulkState.mode === "direct") {
                                            directCancelRef.current = true;
                                            if (directTimerRef.current) {
                                              clearTimeout(directTimerRef.current);
                                              directTimerRef.current = null;
                                            }
                                            setBulkState((prev) => ({
                                              ...prev,
                                              running: false,
                                              phase: "done",
                                              status: "CANCELED",
                                            }));
                                          } else {
                                            const fd = new FormData();
                                            fd.append("intent", "cancel_bulk_operation");
                                            fd.append("operationId", bulkState.operationId);
                                            bulkFetcher.submit(fd, { method: "post" });
                                          }
                                        }}
                                      >
                                        {t.cancelBulkBtn}
                                      </Button>
                                    )}
                                </BlockStack>
                              </Box>
                            )}
                          </BlockStack>
                        </Card>
                      </Layout.Section>
                    </Layout>
                  )}
                </BlockStack>
              )}

              {selectedTab === 4 && (
                <Layout>
                  <Layout.Section>
                    <Card>
                      <BlockStack gap="300">
                        <Text as="h3" variant="headingMd">
                          {lang === "zh" ? "自动预处理默认规则" : "Auto-Repair & Preprocessing Rules"}
                        </Text>
                        <Checkbox
                          label={
                            lang === "zh"
                              ? "缺失或含非法字符时，自动从 Title 生成唯一 URL-safe Handle"
                              : "Auto-generate URL-safe Handle from Title when missing or malformed"
                          }
                          checked={config.autoGenerateHandles}
                          onChange={(val) =>
                            setConfig((prev) => ({ ...prev, autoGenerateHandles: val }))
                          }
                        />
                        <Checkbox
                          label={
                            lang === "zh"
                              ? "自动清洗价格货币符号/千分位，并转换重量单位（kg/lb/oz -> g）"
                              : "Normalize prices (strip currency symbols/commas) & convert weights to grams"
                          }
                          checked={config.normalizePrices}
                          onChange={(val) =>
                            setConfig((prev) => ({ ...prev, normalizePrices: val }))
                          }
                        />
                        <Checkbox
                          label={
                            lang === "zh"
                              ? "自动规范化布尔值（yes/1/是 -> TRUE）与商品状态（上架 -> active）"
                              : "Normalize booleans (yes/1 -> TRUE) & Product Status values"
                          }
                          checked={config.normalizeBooleans}
                          onChange={(val) =>
                            setConfig((prev) => ({ ...prev, normalizeBooleans: val }))
                          }
                        />
                        <Checkbox
                          label={
                            lang === "zh"
                              ? "自动将 // 或 http:// 图片链接升级为 https:// 并编码空格"
                              : "Upgrade protocol-relative (//) and http:// image URLs to https://"
                          }
                          checked={config.upgradeHttpImages}
                          onChange={(val) =>
                            setConfig((prev) => ({ ...prev, upgradeHttpImages: val }))
                          }
                        />
                        <Checkbox
                          label={
                            lang === "zh"
                              ? "缺失 Option Name 时自动补全默认规格名称"
                              : "Auto-fill missing Option1/2/3 Name when Option Value is present"
                          }
                          checked={config.fixOptionNames}
                          onChange={(val) =>
                            setConfig((prev) => ({ ...prev, fixOptionNames: val }))
                          }
                        />
                        <Checkbox
                          label={
                            lang === "zh"
                              ? "清除零宽空格（\\u200B）及不可见控制字符"
                              : "Strip zero-width spaces and hidden control characters"
                          }
                          checked={config.stripInvisibleChars}
                          onChange={(val) =>
                            setConfig((prev) => ({ ...prev, stripInvisibleChars: val }))
                          }
                        />
                        <Checkbox
                          label={
                            lang === "zh"
                              ? "CSV 内出现重复 SKU 时自动追加行号后缀去重（谨慎开启）"
                              : "Auto-suffix duplicate SKUs inside CSV (optional)"
                          }
                          checked={config.dedupeSkus}
                          onChange={(val) =>
                            setConfig((prev) => ({ ...prev, dedupeSkus: val }))
                          }
                        />
                      </BlockStack>
                    </Card>
                  </Layout.Section>

                  <Layout.Section variant="oneThird">
                    <Card>
                      <BlockStack gap="300">
                        <Text as="h3" variant="headingMd">
                          {lang === "zh" ? "最近 Bulk 导入记录" : "Recent Bulk Import Jobs"}
                        </Text>
                        {config.recentImports.length === 0 ? (
                          <Text as="p" variant="bodySm" tone="subdued">
                            {lang === "zh"
                              ? "暂无 Bulk 直导入记录。"
                              : "No direct Bulk Import runs recorded yet."}
                          </Text>
                        ) : (
                          <BlockStack gap="200">
                            {config.recentImports.map((job) => (
                              <Box
                                key={job.id}
                                padding="200"
                                borderWidth="025"
                                borderColor="border"
                                borderRadius="200"
                              >
                                <BlockStack gap="100">
                                  <InlineStack align="space-between">
                                    <Text as="span" variant="bodySm" fontWeight="semibold">
                                      {job.fileName} ({job.batchLabel})
                                    </Text>
                                    <Badge
                                      tone={job.status === "COMPLETED" ? "success" : "critical"}
                                    >
                                      {job.status}
                                    </Badge>
                                  </InlineStack>
                                  <Text as="span" variant="bodySm" tone="subdued">
                                    {job.succeeded} ok / {job.failed} failed ·{" "}
                                    {String(job.createdAt).slice(0, 16).replace("T", " ")}
                                  </Text>
                                </BlockStack>
                              </Box>
                            ))}
                          </BlockStack>
                        )}
                      </BlockStack>
                    </Card>
                  </Layout.Section>
                </Layout>
              )}
            </Box>
          </Tabs>
        </Card>
      </BlockStack>

      <Modal
        open={Boolean(editingIssue)}
        onClose={() => setEditingIssue(null)}
        title={t.modalFixTitle}
        primaryAction={{
          content: t.modalSaveFix,
          onAction: handleSaveInlineFix,
        }}
        secondaryActions={[
          {
            content: t.modalCancel,
            onAction: () => setEditingIssue(null),
          },
        ]}
      >
        <Modal.Section>
          {editingIssue && (
            <BlockStack gap="300">
              <Text as="p" variant="bodySm" tone="subdued">
                Row #{editingIssue.rowNumber} · {editingIssue.code} · {editingIssue.column}
              </Text>
              <TextField
                label={editingIssue.column}
                value={editFieldValue}
                onChange={setEditFieldValue}
                helpText={`Suggested: ${editingIssue.fixPreview}`}
                autoComplete="off"
              />
            </BlockStack>
          )}
        </Modal.Section>
      </Modal>

      <Modal
        open={bulkModalOpen}
        onClose={() => setBulkModalOpen(false)}
        title={t.bulkConfirmTitle}
        primaryAction={{
          content: t.bulkConfirmBtn,
          onAction: startDirectBulkImport,
        }}
        secondaryActions={[
          {
            content: t.modalCancel,
            onAction: () => setBulkModalOpen(false),
          },
        ]}
      >
        <Modal.Section>
          <BlockStack gap="300">
            <Text as="p" variant="bodyMd">
              {t.bulkConfirmDesc}
            </Text>
            <Checkbox
              label={t.skipInvalidLabel}
              checked={skipInvalidBulk}
              onChange={setSkipInvalidBulk}
            />
          </BlockStack>
        </Modal.Section>
      </Modal>
    </Page>
  );
}
