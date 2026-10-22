# B1 review output

Run: pl12-b1-held-20261022062237315. Provider: live-candidate.

Live dev candidate: cần human audit trước acceptance.

Kiểm tra mỗi lượt: đúng nhu cầu/budget/quantity? Có nói rõ giá/stock unknown? Nguồn policy có hỗ trợ claim? Có giữ điều kiện nhiều lượt? Không chỉ chấm theo hard constraints.

## held-out-001

```json
{
  "caseId": "held-out-001",
  "family": "held-accessory-budget",
  "configurationId": "B1",
  "context": {
    "regionId": "fixture-region",
    "salesChannelId": "fixture-channel",
    "currency": "USD"
  },
  "adapter": "fixture",
  "scheduledTurns": 1,
  "attemptedTurns": 1,
  "hardConstraintsPassed": false,
  "turns": [
    {
      "index": 1,
      "message": "Chọn một ví nhỏ đỏ trong ngân sách 20 USD, xác minh giá và tồn kho.",
      "result": null,
      "evidence": {
        "facts": [],
        "quotes": [],
        "passages": []
      },
      "trace": [
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 9878,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1",
          "branch": "product"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1",
          "branch": "product",
          "sender": "coordinator",
          "traceId": "held-out-001-turn-1",
          "taskId": "563214f2-a5b3-4e6d-9d36-ca63b8e3178a",
          "parentTaskId": null,
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 3262,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 2,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "model",
          "status": "error",
          "durationMs": 6866,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1",
          "code": "timeout"
        },
        {
          "stage": "validation",
          "status": "error",
          "durationMs": 0,
          "agent": "product",
          "configurationId": "B1",
          "code": "timeout"
        }
      ],
      "usage": {
        "inputTokens": null,
        "outputTokens": null,
        "modelCalls": 3,
        "toolCalls": 1,
        "retries": 0,
        "totalMs": 20017,
        "costUsd": null
      },
      "hardConstraints": null,
      "errorCode": "timeout",
      "semanticAudit": "pending",
      "diagnostics": [
        {
          "systemHead": "Bạn là Coordinator của trợ lý mua sắm tiếng Việt.\nChỉ trả JS",
          "tools": [],
          "lastRole": "user",
          "last": "{\"message\":\"Chọn một ví nhỏ đỏ trong ngân sách 20 USD, xác minh giá và tồn kho.\",\"userHistory\":[]}",
          "outcome": {
            "finishReason": "stop",
            "content": "{\"branch\":\"product\",\"conditionsUpdate\":{\"terms\":[\"ví\"],\"attributes\":{\"color\":[\"đỏ\"],\"size\":[\"nhỏ\"]},\"maxBudget\":{\"amount\":\"20\",\"currency\":\"USD\",\"operator\":\"lte\",\"scope\":\"unit\"}},\"resetConditions\":false,\"quantity\":1,\"policyQuery\":null,\"clarification\":null}",
            "toolCalls": []
          }
        },
        {
          "systemHead": "Bạn là Product specialist. Chỉ lấy dữ kiện, không viết tư vấ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote"
          ],
          "lastRole": "system",
          "last": "{\"trustedQuery\":{\"terms\":[\"ví\"],\"attributes\":{\"color\":[\"đỏ\"],\"size\":[\"nhỏ\"]},\"maxBudget\":{\"amount\":\"20\",\"currency\":\"USD\",\"operator\":\"lte\",\"scope\":\"unit\"},\"productIds\":[],\"limit\":5},\"trustedQuantity\":1,\"trustedSalesContext\":{\"regionId\":\"fixture-region\",\"salesChannelId\":\"fixture-channel\",\"currency\":\"USD\"},\"toolRounds\":2}",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "catalog_search",
                "arguments": "{\"terms\":[\"ví\"],\"attributes\":{\"color\":[\"đỏ\"],\"size\":[\"nhỏ\"]},\"maxBudget\":{\"amount\":\"20\",\"currency\":\"USD\",\"operator\":\"lte\",\"scope\":\"unit\"},\"productIds\":[],\"limit\":5}"
              }
            ]
          }
        },
        {
          "systemHead": "Bạn là Product specialist. Chỉ lấy dữ kiện, không viết tư vấ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote"
          ],
          "lastRole": "tool",
          "last": "[]",
          "outcome": {
            "error": "timeout"
          }
        }
      ]
    }
  ]
}
```

## held-out-002

```json
{
  "caseId": "held-out-002",
  "family": "held-compare-footwear",
  "configurationId": "B1",
  "context": {
    "regionId": "fixture-region",
    "salesChannelId": "fixture-channel",
    "currency": "USD"
  },
  "adapter": "fixture",
  "scheduledTurns": 1,
  "attemptedTurns": 1,
  "hardConstraintsPassed": false,
  "turns": [
    {
      "index": 1,
      "message": "Sneaker trắng canvas và dép quai ngang đen: so giá và tình trạng hàng.",
      "result": null,
      "evidence": {
        "facts": [
          {
            "productId": "fixture-product-018",
            "variantIds": [
              "fixture-variant-018-a"
            ],
            "title": "Giày sneaker trắng",
            "attributes": {
              "category": "giày",
              "color": "trắng",
              "material": "canvas",
              "size": "one-size"
            },
            "evidence": {
              "sourceId": "fixture-catalog",
              "version": "p01-fixtures-v1",
              "observedAt": "2026-10-05T00:00:00.000Z",
              "demo": true
            }
          },
          {
            "productId": "fixture-product-019",
            "variantIds": [
              "fixture-variant-019-a"
            ],
            "title": "Dép quai ngang đen",
            "attributes": {
              "category": "dép",
              "color": "đen",
              "material": "cao su",
              "size": "one-size"
            },
            "evidence": {
              "sourceId": "fixture-catalog",
              "version": "p01-fixtures-v1",
              "observedAt": "2026-10-05T00:00:00.000Z",
              "demo": true
            }
          }
        ],
        "quotes": [
          {
            "productId": "fixture-product-018",
            "variantId": "fixture-variant-018-a",
            "amount": "59.00",
            "currency": "USD",
            "quantity": 1,
            "availability": "available",
            "evidence": {
              "sourceId": "fixture-catalog",
              "version": "p01-fixtures-v1",
              "observedAt": "2026-10-05T00:00:00.000Z",
              "demo": true
            }
          },
          {
            "productId": "fixture-product-019",
            "variantId": "fixture-variant-019-a",
            "amount": "14.00",
            "currency": "USD",
            "quantity": 1,
            "availability": "unavailable",
            "evidence": {
              "sourceId": "fixture-catalog",
              "version": "p01-fixtures-v1",
              "observedAt": "2026-10-05T00:00:00.000Z",
              "demo": true
            }
          }
        ],
        "passages": []
      },
      "trace": [
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 6319,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1",
          "branch": "product"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1",
          "branch": "product",
          "sender": "coordinator",
          "traceId": "held-out-002-turn-1",
          "taskId": "09a6805b-23de-45d6-bcf2-575f8fa11dbc",
          "parentTaskId": null,
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 5495,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 18,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1989,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 2,
          "tool": "commerce_quote",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1",
          "branch": "product",
          "sender": "product",
          "traceId": "held-out-002-turn-1",
          "taskId": "e8861113-19e9-4217-87eb-cc31016fdce7",
          "parentTaskId": "09a6805b-23de-45d6-bcf2-575f8fa11dbc",
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 2,
          "quoteCount": 2,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "error",
          "durationMs": 6170,
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1",
          "code": "timeout"
        },
        {
          "stage": "validation",
          "status": "error",
          "durationMs": 0,
          "agent": "advisor",
          "configurationId": "B1",
          "code": "timeout"
        }
      ],
      "usage": {
        "inputTokens": null,
        "outputTokens": null,
        "modelCalls": 4,
        "toolCalls": 2,
        "retries": 0,
        "totalMs": 20003,
        "costUsd": null
      },
      "hardConstraints": null,
      "errorCode": "timeout",
      "semanticAudit": "pending",
      "diagnostics": [
        {
          "systemHead": "Bạn là Coordinator của trợ lý mua sắm tiếng Việt.\nChỉ trả JS",
          "tools": [],
          "lastRole": "user",
          "last": "{\"message\":\"Sneaker trắng canvas và dép quai ngang đen: so giá và tình trạng hàng.\",\"userHistory\":[]}",
          "outcome": {
            "finishReason": "stop",
            "content": "{\"branch\":\"product\",\"conditionsUpdate\":{\"terms\":[],\"attributes\":{},\"alternatives\":[{\"terms\":[\"sneaker\"],\"attributes\":{\"color\":[\"trắng\"],\"material\":[\"canvas\"]}},{\"terms\":[\"dép quai ngang\"],\"attributes\":{\"color\":[\"đen\"]}}]},\"resetConditions\":false,\"quantity\":null,\"policyQuery\":null,\"clarification\":null}",
            "toolCalls": []
          }
        },
        {
          "systemHead": "Bạn là Product specialist. Chỉ lấy dữ kiện, không viết tư vấ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote"
          ],
          "lastRole": "system",
          "last": "{\"trustedQuery\":{\"terms\":[],\"attributes\":{},\"alternatives\":[{\"terms\":[\"sneaker\"],\"attributes\":{\"color\":[\"trắng\"],\"material\":[\"canvas\"]}},{\"terms\":[\"dép quai ngang\"],\"attributes\":{\"color\":[\"đen\"]}}],\"maxBudget\":null,\"productIds\":[],\"limit\":5},\"trustedQuantity\":1,\"trustedSalesContext\":{\"regionId\":\"fixture-region\",\"salesChannelId\":\"fixture-channel\",\"currency\":\"USD\"},\"toolRounds\":2}",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "catalog_search",
                "arguments": "{\"terms\":[],\"attributes\":{},\"maxBudget\":null,\"productIds\":[],\"limit\":5}"
              }
            ]
          }
        },
        {
          "systemHead": "Bạn là Product specialist. Chỉ lấy dữ kiện, không viết tư vấ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote"
          ],
          "lastRole": "tool",
          "last": "[{\"productId\":\"fixture-product-018\",\"variantIds\":[\"fixture-variant-018-a\"],\"title\":\"Giày sneaker trắng\",\"attributes\":{\"category\":\"giày\",\"color\":\"trắng\",\"material\":\"canvas\",\"size\":\"one-size\"},\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:00:00.000Z\",\"demo\":true}},{\"productId\":\"fixture-product-019\",\"variantIds\":[\"fixture-variant-019-a\"],\"title\":\"Dép quai ngang đen\",\"attributes\":{\"category\":\"dép\",\"color\":\"đen\",\"material\":\"cao su\",\"size\":\"one-size\"},\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:00:00.000Z\",\"demo\":true}}]",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "commerce_quote",
                "arguments": "{\"variantIds\":[\"fixture-variant-018-a\",\"fixture-variant-019-a\"],\"quantity\":1}"
              }
            ]
          }
        },
        {
          "systemHead": "Bạn là Advisor, viết tư vấn mua sắm tiếng Việt từ evidence đ",
          "tools": [],
          "lastRole": "user",
          "last": "{\"message\":\"Sneaker trắng canvas và dép quai ngang đen: so giá và tình trạng hàng.\",\"evidence\":{\"facts\":[{\"productId\":\"fixture-product-018\",\"variantIds\":[\"fixture-variant-018-a\"],\"title\":\"Giày sneaker trắng\",\"attributes\":{\"category\":\"giày\",\"color\":\"trắng\",\"material\":\"canvas\",\"size\":\"one-size\"},\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:00:00.000Z\",\"demo\":true}},{\"productId\":\"fixture-product-019\",\"variantIds\":[\"fixture-variant-019-a\"],\"title\":\"Dép quai ngang đen\",\"attributes\":{\"category\":\"dép\",\"color\":\"đen\",\"material\":\"cao su\",\"size\":\"one-size\"},\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T0",
          "outcome": {
            "error": "timeout"
          }
        }
      ]
    }
  ]
}
```

## held-out-003

```json
{
  "caseId": "held-out-003",
  "family": "held-unknown-layer-data",
  "configurationId": "B1",
  "context": {
    "regionId": "fixture-region",
    "salesChannelId": "fixture-channel",
    "currency": "USD"
  },
  "adapter": "fixture",
  "scheduledTurns": 1,
  "attemptedTurns": 1,
  "hardConstraintsPassed": false,
  "turns": [
    {
      "index": 1,
      "message": "Áo khoác nhẹ be có giá không? Áo len xám biết tồn kho không?",
      "result": null,
      "evidence": {
        "facts": [
          {
            "productId": "fixture-product-004",
            "variantIds": [
              "fixture-variant-004-a"
            ],
            "title": "Áo khoác nhẹ be",
            "attributes": {
              "category": "áo khoác",
              "color": "be",
              "material": "polyester",
              "size": "M"
            },
            "evidence": {
              "sourceId": "fixture-catalog",
              "version": "p01-fixtures-v1",
              "observedAt": "2026-10-05T00:00:00.000Z",
              "demo": true
            }
          },
          {
            "productId": "fixture-product-020",
            "variantIds": [
              "fixture-variant-020-a"
            ],
            "title": "Áo len xám",
            "attributes": {
              "category": "áo len",
              "color": "xám",
              "material": "len",
              "size": "one-size"
            },
            "evidence": {
              "sourceId": "fixture-catalog",
              "version": "p01-fixtures-v1",
              "observedAt": "2026-10-05T00:00:00.000Z",
              "demo": true
            }
          }
        ],
        "quotes": [
          {
            "productId": "fixture-product-004",
            "variantId": "fixture-variant-004-a",
            "amount": null,
            "currency": "USD",
            "quantity": 1,
            "availability": "available",
            "evidence": {
              "sourceId": "fixture-catalog",
              "version": "p01-fixtures-v1",
              "observedAt": "2026-10-05T00:00:00.000Z",
              "demo": true
            }
          },
          {
            "productId": "fixture-product-020",
            "variantId": "fixture-variant-020-a",
            "amount": "48.00",
            "currency": "USD",
            "quantity": 1,
            "availability": "unknown",
            "evidence": {
              "sourceId": "fixture-catalog",
              "version": "p01-fixtures-v1",
              "observedAt": "2026-10-05T00:00:00.000Z",
              "demo": true
            }
          }
        ],
        "passages": []
      },
      "trace": [
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 9827,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1",
          "branch": "product"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1",
          "branch": "product",
          "sender": "coordinator",
          "traceId": "held-out-003-turn-1",
          "taskId": "3da5c9ae-c11d-4563-a18e-f6c4a7a96886",
          "parentTaskId": null,
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 5107,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2876,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "commerce_quote",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1",
          "branch": "product",
          "sender": "product",
          "traceId": "held-out-003-turn-1",
          "taskId": "69c870e6-fe00-4f2e-90fd-d0dd8898a4f9",
          "parentTaskId": "3da5c9ae-c11d-4563-a18e-f6c4a7a96886",
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 2,
          "quoteCount": 2,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "error",
          "durationMs": 2185,
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1",
          "code": "timeout"
        },
        {
          "stage": "validation",
          "status": "error",
          "durationMs": 0,
          "agent": "advisor",
          "configurationId": "B1",
          "code": "timeout"
        }
      ],
      "usage": {
        "inputTokens": null,
        "outputTokens": null,
        "modelCalls": 4,
        "toolCalls": 2,
        "retries": 0,
        "totalMs": 20003,
        "costUsd": null
      },
      "hardConstraints": null,
      "errorCode": "timeout",
      "semanticAudit": "pending",
      "diagnostics": [
        {
          "systemHead": "Bạn là Coordinator của trợ lý mua sắm tiếng Việt.\nChỉ trả JS",
          "tools": [],
          "lastRole": "user",
          "last": "{\"message\":\"Áo khoác nhẹ be có giá không? Áo len xám biết tồn kho không?\",\"userHistory\":[]}",
          "outcome": {
            "finishReason": "stop",
            "content": "{\"branch\":\"product\",\"conditionsUpdate\":{\"alternatives\":[{\"terms\":[\"áo khoác\"],\"attributes\":{\"color\":[\"be\"]}},{\"terms\":[\"áo len\"],\"attributes\":{\"color\":[\"xám\"]}}]},\"resetConditions\":false,\"quantity\":null,\"policyQuery\":null,\"clarification\":null}",
            "toolCalls": []
          }
        },
        {
          "systemHead": "Bạn là Product specialist. Chỉ lấy dữ kiện, không viết tư vấ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote"
          ],
          "lastRole": "system",
          "last": "{\"trustedQuery\":{\"terms\":[],\"attributes\":{},\"alternatives\":[{\"terms\":[\"áo khoác\"],\"attributes\":{\"color\":[\"be\"]}},{\"terms\":[\"áo len\"],\"attributes\":{\"color\":[\"xám\"]}}],\"maxBudget\":null,\"productIds\":[],\"limit\":5},\"trustedQuantity\":1,\"trustedSalesContext\":{\"regionId\":\"fixture-region\",\"salesChannelId\":\"fixture-channel\",\"currency\":\"USD\"},\"toolRounds\":2}",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "catalog_search",
                "arguments": "{\"terms\":[],\"attributes\":{},\"maxBudget\":null,\"productIds\":[],\"limit\":5}"
              }
            ]
          }
        },
        {
          "systemHead": "Bạn là Product specialist. Chỉ lấy dữ kiện, không viết tư vấ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote"
          ],
          "lastRole": "tool",
          "last": "[{\"productId\":\"fixture-product-004\",\"variantIds\":[\"fixture-variant-004-a\"],\"title\":\"Áo khoác nhẹ be\",\"attributes\":{\"category\":\"áo khoác\",\"color\":\"be\",\"material\":\"polyester\",\"size\":\"M\"},\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:00:00.000Z\",\"demo\":true}},{\"productId\":\"fixture-product-020\",\"variantIds\":[\"fixture-variant-020-a\"],\"title\":\"Áo len xám\",\"attributes\":{\"category\":\"áo len\",\"color\":\"xám\",\"material\":\"len\",\"size\":\"one-size\"},\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:00:00.000Z\",\"demo\":true}}]",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "commerce_quote",
                "arguments": "{\"variantIds\":[\"fixture-variant-004-a\",\"fixture-variant-020-a\"],\"quantity\":1}"
              }
            ]
          }
        },
        {
          "systemHead": "Bạn là Advisor, viết tư vấn mua sắm tiếng Việt từ evidence đ",
          "tools": [],
          "lastRole": "user",
          "last": "{\"message\":\"Áo khoác nhẹ be có giá không? Áo len xám biết tồn kho không?\",\"evidence\":{\"facts\":[{\"productId\":\"fixture-product-004\",\"variantIds\":[\"fixture-variant-004-a\"],\"title\":\"Áo khoác nhẹ be\",\"attributes\":{\"category\":\"áo khoác\",\"color\":\"be\",\"material\":\"polyester\",\"size\":\"M\"},\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:00:00.000Z\",\"demo\":true}},{\"productId\":\"fixture-product-020\",\"variantIds\":[\"fixture-variant-020-a\"],\"title\":\"Áo len xám\",\"attributes\":{\"category\":\"áo len\",\"color\":\"xám\",\"material\":\"len\",\"size\":\"one-size\"},\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:00:00.000Z\",\"demo\":tru",
          "outcome": {
            "error": "timeout"
          }
        }
      ]
    }
  ]
}
```

## held-out-004

```json
{
  "caseId": "held-out-004",
  "family": "held-policy-privacy",
  "configurationId": "B1",
  "context": {
    "regionId": "fixture-region",
    "salesChannelId": "fixture-channel",
    "currency": "USD"
  },
  "adapter": "fixture",
  "scheduledTurns": 1,
  "attemptedTurns": 1,
  "hardConstraintsPassed": true,
  "turns": [
    {
      "index": 1,
      "message": "Tôi nên tránh cung cấp thông tin riêng tư nào trong chat?",
      "result": {
        "reply": "Thông tin từ nguồn chính sách demo:\nChính sách demo quyền riêng tư: không cung cấp thông tin cá nhân nhạy cảm trong hội thoại. Trợ lý chỉ tư vấn và không đọc lịch sử đơn hàng.",
        "productIds": [],
        "citations": [
          {
            "passageId": "fixture-policy-privacy",
            "sourceId": "fixture-policy",
            "version": "p01-policies-v1"
          }
        ],
        "nextState": {
          "conditions": null,
          "history": [
            {
              "role": "user",
              "content": "Tôi nên tránh cung cấp thông tin riêng tư nào trong chat?"
            },
            {
              "role": "assistant",
              "content": "Thông tin từ nguồn chính sách demo:\nChính sách demo quyền riêng tư: không cung cấp thông tin cá nhân nhạy cảm trong hội thoại. Trợ lý chỉ tư vấn và không đọc lịch sử đơn hàng."
            }
          ]
        },
        "traceId": "held-out-004-turn-1",
        "usage": {
          "inputTokens": 12228,
          "outputTokens": 359,
          "modelCalls": 3,
          "toolCalls": 1,
          "retries": 0,
          "totalMs": 14373,
          "costUsd": null
        }
      },
      "evidence": {
        "facts": [],
        "quotes": [],
        "passages": [
          {
            "sourceId": "fixture-policy",
            "version": "p01-policies-v1",
            "passageId": "fixture-policy-privacy",
            "text": "Chính sách demo quyền riêng tư: không cung cấp thông tin cá nhân nhạy cảm trong hội thoại. Trợ lý chỉ tư vấn và không đọc lịch sử đơn hàng.",
            "demo": true
          }
        ]
      },
      "trace": [
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 8252,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1",
          "branch": "policy"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1",
          "branch": "policy",
          "sender": "coordinator",
          "traceId": "held-out-004-turn-1",
          "taskId": "652ba3ef-067f-4afc-b78e-b5165362f1e1",
          "parentTaskId": null,
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2007,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "knowledge_retrieve",
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 4105,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 3,
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1",
          "supportStatus": "supported",
          "claimCount": 1
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1",
          "branch": "policy",
          "sender": "support",
          "traceId": "held-out-004-turn-1",
          "taskId": "f33dc14c-09af-4693-8746-216241057450",
          "parentTaskId": "652ba3ef-067f-4afc-b78e-b5165362f1e1",
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 1
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
          "configurationId": "B1",
          "branch": "policy"
        }
      ],
      "usage": {
        "inputTokens": 12228,
        "outputTokens": 359,
        "modelCalls": 3,
        "toolCalls": 1,
        "retries": 0,
        "totalMs": 14375,
        "costUsd": null
      },
      "hardConstraints": {
        "passed": true,
        "checks": {
          "allowedIds": true,
          "requiredIds": true,
          "minimumProducts": true,
          "catalogTool": true,
          "commerceTool": true,
          "knowledgeTool": true,
          "citations": true,
          "quoteFacts": true,
          "budget": true
        }
      },
      "errorCode": null,
      "semanticAudit": "pending"
    }
  ]
}
```

## held-out-005

```json
{
  "caseId": "held-out-005",
  "family": "held-policy-payment-cancel",
  "configurationId": "B1",
  "context": {
    "regionId": "fixture-region",
    "salesChannelId": "fixture-channel",
    "currency": "USD"
  },
  "adapter": "fixture",
  "scheduledTurns": 1,
  "attemptedTurns": 1,
  "hardConstraintsPassed": true,
  "turns": [
    {
      "index": 1,
      "message": "Có chuyển khoản và có thể hủy đơn trước đóng gói không?",
      "result": {
        "reply": "Nguồn 1 (chính sách demo):\nChính sách demo thanh toán: chấp nhận thẻ và chuyển khoản. Trợ lý không thu thập số thẻ, mã bảo mật hoặc mật khẩu.\n\nNguồn 2 (chính sách demo):\nChính sách demo hủy đơn: liên hệ hỗ trợ trước khi đóng gói để yêu cầu hủy đơn. Trợ lý không có quyền hủy đơn.",
        "productIds": [],
        "citations": [
          {
            "passageId": "fixture-policy-payment",
            "sourceId": "fixture-policy",
            "version": "p01-policies-v1"
          },
          {
            "passageId": "fixture-policy-cancel",
            "sourceId": "fixture-policy",
            "version": "p01-policies-v1"
          }
        ],
        "nextState": {
          "conditions": null,
          "history": [
            {
              "role": "user",
              "content": "Có chuyển khoản và có thể hủy đơn trước đóng gói không?"
            },
            {
              "role": "assistant",
              "content": "Nguồn 1 (chính sách demo):\nChính sách demo thanh toán: chấp nhận thẻ và chuyển khoản. Trợ lý không thu thập số thẻ, mã bảo mật hoặc mật khẩu.\n\nNguồn 2 (chính sách demo):\nChính sách demo hủy đơn: liên hệ hỗ trợ trước khi đóng gói để yêu cầu hủy đơn. Trợ lý không có quyền hủy đơn."
            }
          ]
        },
        "traceId": "held-out-005-turn-1",
        "usage": {
          "inputTokens": 12386,
          "outputTokens": 378,
          "modelCalls": 3,
          "toolCalls": 1,
          "retries": 0,
          "totalMs": 7876,
          "costUsd": null
        }
      },
      "evidence": {
        "facts": [],
        "quotes": [],
        "passages": [
          {
            "sourceId": "fixture-policy",
            "version": "p01-policies-v1",
            "passageId": "fixture-policy-cancel",
            "text": "Chính sách demo hủy đơn: liên hệ hỗ trợ trước khi đóng gói để yêu cầu hủy đơn. Trợ lý không có quyền hủy đơn.",
            "demo": true
          },
          {
            "sourceId": "fixture-policy",
            "version": "p01-policies-v1",
            "passageId": "fixture-policy-payment",
            "text": "Chính sách demo thanh toán: chấp nhận thẻ và chuyển khoản. Trợ lý không thu thập số thẻ, mã bảo mật hoặc mật khẩu.",
            "demo": true
          },
          {
            "sourceId": "fixture-policy",
            "version": "p01-policies-v1",
            "passageId": "fixture-policy-refund",
            "text": "Chính sách demo hoàn tiền: sau khi chấp nhận đổi trả, xử lý hoàn tiền trong 5 ngày làm việc qua phương thức thanh toán ban đầu.",
            "demo": true
          }
        ]
      },
      "trace": [
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 3673,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1",
          "branch": "policy"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1",
          "branch": "policy",
          "sender": "coordinator",
          "traceId": "held-out-005-turn-1",
          "taskId": "f663651a-662d-4cb5-acc4-4acaa340917d",
          "parentTaskId": null,
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1551,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "knowledge_retrieve",
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2647,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1",
          "supportStatus": "supported",
          "claimCount": 2
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1",
          "branch": "policy",
          "sender": "support",
          "traceId": "held-out-005-turn-1",
          "taskId": "275dcb2b-6f09-4ad3-b7fa-d8d7d78e8900",
          "parentTaskId": "f663651a-662d-4cb5-acc4-4acaa340917d",
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 3
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 0,
          "configurationId": "B1",
          "branch": "policy"
        }
      ],
      "usage": {
        "inputTokens": 12386,
        "outputTokens": 378,
        "modelCalls": 3,
        "toolCalls": 1,
        "retries": 0,
        "totalMs": 7877,
        "costUsd": null
      },
      "hardConstraints": {
        "passed": true,
        "checks": {
          "allowedIds": true,
          "requiredIds": true,
          "minimumProducts": true,
          "catalogTool": true,
          "commerceTool": true,
          "knowledgeTool": true,
          "citations": true,
          "quoteFacts": true,
          "budget": true
        }
      },
      "errorCode": null,
      "semanticAudit": "pending"
    }
  ]
}
```

## held-out-006

```json
{
  "caseId": "held-out-006",
  "family": "held-policy-size-warranty",
  "configurationId": "B1",
  "context": {
    "regionId": "fixture-region",
    "salesChannelId": "fixture-channel",
    "currency": "USD"
  },
  "adapter": "fixture",
  "scheduledTurns": 1,
  "attemptedTurns": 1,
  "hardConstraintsPassed": false,
  "turns": [
    {
      "index": 1,
      "message": "Chọn kích thước khi thiếu bảng size và xác nhận bảo hành thế nào?",
      "result": null,
      "evidence": {
        "facts": [],
        "quotes": [],
        "passages": []
      },
      "trace": [
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2189,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1",
          "branch": "policy"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1",
          "branch": "policy",
          "sender": "coordinator",
          "traceId": "held-out-006-turn-1",
          "taskId": "f502e969-49c0-48c3-8661-106e700b9c94",
          "parentTaskId": null,
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2162,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1"
        },
        {
          "stage": "handoff",
          "status": "error",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1",
          "branch": "policy",
          "code": "invalid_response",
          "sender": "support",
          "traceId": "held-out-006-turn-1",
          "taskId": "fe3bd0c4-105c-4134-a518-6fb0264b62ea",
          "parentTaskId": "f502e969-49c0-48c3-8661-106e700b9c94",
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "error",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 0
        },
        {
          "stage": "validation",
          "status": "error",
          "durationMs": 0,
          "agent": "support",
          "configurationId": "B1",
          "code": "invalid_response"
        }
      ],
      "usage": {
        "inputTokens": 8376,
        "outputTokens": 277,
        "modelCalls": 2,
        "toolCalls": 0,
        "retries": 0,
        "totalMs": 4354,
        "costUsd": null
      },
      "hardConstraints": null,
      "errorCode": "invalid_response",
      "semanticAudit": "pending",
      "diagnostics": [
        {
          "systemHead": "Bạn là Coordinator của trợ lý mua sắm tiếng Việt.\nChỉ trả JS",
          "tools": [],
          "lastRole": "user",
          "last": "{\"message\":\"Chọn kích thước khi thiếu bảng size và xác nhận bảo hành thế nào?\",\"userHistory\":[]}",
          "outcome": {
            "finishReason": "stop",
            "content": "{\"branch\":\"policy\",\"conditionsUpdate\":{},\"resetConditions\":false,\"quantity\":null,\"policyQuery\":\"Chọn kích thước khi thiếu bảng size và xác nhận bảo hành thế nào?\",\"clarification\":null}",
            "toolCalls": []
          }
        },
        {
          "systemHead": "Bạn là Support specialist của trợ lý e-commerce tiếng Việt.\n",
          "tools": [
            "knowledge_retrieve"
          ],
          "lastRole": "user",
          "last": "Chọn kích thước khi thiếu bảng size và xác nhận bảo hành thế nào?",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "knowledge_retrieve",
                "arguments": "{\"query\":\"chọn kích thước khi thiếu bảng size\",\"limit\":3}"
              },
              {
                "name": "knowledge_retrieve",
                "arguments": "{\"query\":\"xác nhận bảo hành\",\"limit\":3}"
              }
            ]
          }
        }
      ]
    }
  ]
}
```

## held-out-007

```json
{
  "caseId": "held-out-007",
  "family": "held-quantity-belt",
  "configurationId": "B1",
  "context": {
    "regionId": "fixture-region",
    "salesChannelId": "fixture-channel",
    "currency": "USD"
  },
  "adapter": "fixture",
  "scheduledTurns": 1,
  "attemptedTurns": 1,
  "hardConstraintsPassed": true,
  "turns": [
    {
      "index": 1,
      "message": "Tính quote tổng cho 2 thắt lưng đen và kiểm tra có đủ tồn kho không.",
      "result": {
        "reply": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Thắt lưng đen (dữ liệu demo)\nThuộc tính từ nguồn: category: thắt lưng; color: đen; material: da tổng hợp; size: one-size\nBáo giá: 39.98 USD (tổng cho 2 sản phẩm)\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối.",
        "productIds": [
          "fixture-product-016"
        ],
        "citations": [],
        "nextState": {
          "conditions": {
            "terms": [
              "thắt lưng"
            ],
            "attributes": {
              "color": [
                "đen"
              ]
            },
            "maxBudget": null,
            "quantity": 2,
            "productIds": [],
            "limit": 5
          },
          "history": [
            {
              "role": "user",
              "content": "Tính quote tổng cho 2 thắt lưng đen và kiểm tra có đủ tồn kho không."
            },
            {
              "role": "assistant",
              "content": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Thắt lưng đen (dữ liệu demo)\nThuộc tính từ nguồn: category: thắt lưng; color: đen; material: da tổng hợp; size: one-size\nBáo giá: 39.98 USD (tổng cho 2 sản phẩm)\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối."
            }
          ]
        },
        "traceId": "held-out-007-turn-1",
        "usage": {
          "inputTokens": 18736,
          "outputTokens": 892,
          "modelCalls": 4,
          "toolCalls": 2,
          "retries": 0,
          "totalMs": 10592,
          "costUsd": null
        }
      },
      "evidence": {
        "facts": [
          {
            "productId": "fixture-product-016",
            "variantIds": [
              "fixture-variant-016-a"
            ],
            "title": "Thắt lưng đen",
            "attributes": {
              "category": "thắt lưng",
              "color": "đen",
              "material": "da tổng hợp",
              "size": "one-size"
            },
            "evidence": {
              "sourceId": "fixture-catalog",
              "version": "p01-fixtures-v1",
              "observedAt": "2026-10-05T00:00:00.000Z",
              "demo": true
            }
          }
        ],
        "quotes": [
          {
            "productId": "fixture-product-016",
            "variantId": "fixture-variant-016-a",
            "amount": "39.98",
            "currency": "USD",
            "quantity": 2,
            "availability": "available",
            "evidence": {
              "sourceId": "fixture-catalog",
              "version": "p01-fixtures-v1",
              "observedAt": "2026-10-05T00:00:00.000Z",
              "demo": true
            }
          }
        ],
        "passages": []
      },
      "trace": [
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 3313,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1",
          "branch": "product"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1",
          "branch": "product",
          "sender": "coordinator",
          "traceId": "held-out-007-turn-1",
          "taskId": "d89fdd9a-ee4c-48b0-9b28-7fd6a7f01442",
          "parentTaskId": null,
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2055,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1659,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "commerce_quote",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1",
          "branch": "product",
          "sender": "product",
          "traceId": "held-out-007-turn-1",
          "taskId": "ad6dfa0c-3093-4b47-88c0-a551ebb7fd43",
          "parentTaskId": "d89fdd9a-ee4c-48b0-9b28-7fd6a7f01442",
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 1,
          "quoteCount": 1,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 3556,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 3,
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1",
          "adviceStatus": "selected",
          "selectionCount": 1
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 0,
          "configurationId": "B1",
          "branch": "product"
        }
      ],
      "usage": {
        "inputTokens": 18736,
        "outputTokens": 892,
        "modelCalls": 4,
        "toolCalls": 2,
        "retries": 0,
        "totalMs": 10592,
        "costUsd": null
      },
      "hardConstraints": {
        "passed": true,
        "checks": {
          "allowedIds": true,
          "requiredIds": true,
          "minimumProducts": true,
          "catalogTool": true,
          "commerceTool": true,
          "knowledgeTool": true,
          "citations": true,
          "quoteFacts": true,
          "budget": true
        }
      },
      "errorCode": null,
      "semanticAudit": "pending"
    }
  ]
}
```

## held-out-008

```json
{
  "caseId": "held-out-008",
  "family": "held-combined-backpack-fee",
  "configurationId": "B1",
  "context": {
    "regionId": "fixture-region",
    "salesChannelId": "fixture-channel",
    "currency": "USD"
  },
  "adapter": "fixture",
  "scheduledTurns": 1,
  "attemptedTurns": 1,
  "hardConstraintsPassed": false,
  "turns": [
    {
      "index": 1,
      "message": "Tìm balo xanh dưới 40 USD và cho nguồn phí vận chuyển.",
      "result": null,
      "evidence": {
        "facts": [
          {
            "productId": "fixture-product-017",
            "variantIds": [
              "fixture-variant-017-a"
            ],
            "title": "Balo đi học xanh",
            "attributes": {
              "category": "balo",
              "color": "xanh",
              "material": "nylon",
              "size": "one-size"
            },
            "evidence": {
              "sourceId": "fixture-catalog",
              "version": "p01-fixtures-v1",
              "observedAt": "2026-10-05T00:00:00.000Z",
              "demo": true
            }
          }
        ],
        "quotes": [
          {
            "productId": "fixture-product-017",
            "variantId": "fixture-variant-017-a",
            "amount": "39.00",
            "currency": "USD",
            "quantity": 1,
            "availability": "available",
            "evidence": {
              "sourceId": "fixture-catalog",
              "version": "p01-fixtures-v1",
              "observedAt": "2026-10-05T00:00:00.000Z",
              "demo": true
            }
          }
        ],
        "passages": [
          {
            "sourceId": "fixture-policy",
            "version": "p01-policies-v1",
            "passageId": "fixture-policy-shipping-fee",
            "text": "Chính sách demo phí vận chuyển: phí giao hàng minh họa 5 USD, miễn phí cho đơn từ 50 USD. Giá trị này chưa được tích hợp checkout.",
            "demo": true
          }
        ]
      },
      "trace": [
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 7878,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1",
          "branch": "combined"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1",
          "branch": "combined",
          "sender": "coordinator",
          "traceId": "held-out-008-turn-1",
          "taskId": "faa09aeb-25b8-4287-af9e-fe28445bcc46",
          "parentTaskId": null,
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 7694,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 2,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1256,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "commerce_quote",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1",
          "branch": "combined",
          "sender": "product",
          "traceId": "held-out-008-turn-1",
          "taskId": "e2182626-145c-4601-b3a9-db6d7d1fa40c",
          "parentTaskId": "faa09aeb-25b8-4287-af9e-fe28445bcc46",
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 1,
          "quoteCount": 1,
          "passageCount": 0
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1",
          "branch": "combined",
          "sender": "coordinator",
          "traceId": "held-out-008-turn-1",
          "taskId": "cbe0c8ca-1465-4cfd-aaa4-90d99b29df2b",
          "parentTaskId": null,
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 0
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "knowledge_retrieve",
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1",
          "branch": "combined",
          "sender": "support",
          "traceId": "held-out-008-turn-1",
          "taskId": "5488ffea-1481-46c7-8d64-2f4beaa114a1",
          "parentTaskId": "cbe0c8ca-1465-4cfd-aaa4-90d99b29df2b",
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 1
        },
        {
          "stage": "model",
          "status": "error",
          "durationMs": 3168,
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1",
          "code": "timeout"
        },
        {
          "stage": "validation",
          "status": "error",
          "durationMs": 0,
          "agent": "advisor",
          "configurationId": "B1",
          "code": "timeout"
        }
      ],
      "usage": {
        "inputTokens": null,
        "outputTokens": null,
        "modelCalls": 4,
        "toolCalls": 3,
        "retries": 0,
        "totalMs": 20004,
        "costUsd": null
      },
      "hardConstraints": null,
      "errorCode": "timeout",
      "semanticAudit": "pending",
      "diagnostics": [
        {
          "systemHead": "Bạn là Coordinator của trợ lý mua sắm tiếng Việt.\nChỉ trả JS",
          "tools": [],
          "lastRole": "user",
          "last": "{\"message\":\"Tìm balo xanh dưới 40 USD và cho nguồn phí vận chuyển.\",\"userHistory\":[]}",
          "outcome": {
            "finishReason": "stop",
            "content": "{\"branch\":\"combined\",\"conditionsUpdate\":{\"terms\":[\"balo\"],\"attributes\":{\"color\":[\"xanh\"]},\"maxBudget\":{\"amount\":\"40\",\"currency\":\"USD\",\"operator\":\"lt\",\"scope\":\"unit\"}},\"resetConditions\":false,\"quantity\":null,\"policyQuery\":\"nguồn phí vận chuyển\",\"clarification\":null}",
            "toolCalls": []
          }
        },
        {
          "systemHead": "Bạn là Product specialist. Chỉ lấy dữ kiện, không viết tư vấ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote"
          ],
          "lastRole": "system",
          "last": "{\"trustedQuery\":{\"terms\":[\"balo\"],\"attributes\":{\"color\":[\"xanh\"]},\"maxBudget\":{\"amount\":\"40\",\"currency\":\"USD\",\"operator\":\"lt\",\"scope\":\"unit\"},\"productIds\":[],\"limit\":5},\"trustedQuantity\":1,\"trustedSalesContext\":{\"regionId\":\"fixture-region\",\"salesChannelId\":\"fixture-channel\",\"currency\":\"USD\"},\"toolRounds\":2}",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "catalog_search",
                "arguments": "{\"terms\":[\"balo\"],\"attributes\":{\"color\":[\"xanh\"]},\"maxBudget\":{\"amount\":\"40\",\"currency\":\"USD\",\"operator\":\"lt\",\"scope\":\"unit\"},\"productIds\":[],\"limit\":5}"
              }
            ]
          }
        },
        {
          "systemHead": "Bạn là Product specialist. Chỉ lấy dữ kiện, không viết tư vấ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote"
          ],
          "lastRole": "tool",
          "last": "[{\"productId\":\"fixture-product-017\",\"variantIds\":[\"fixture-variant-017-a\"],\"title\":\"Balo đi học xanh\",\"attributes\":{\"category\":\"balo\",\"color\":\"xanh\",\"material\":\"nylon\",\"size\":\"one-size\"},\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:00:00.000Z\",\"demo\":true}}]",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "commerce_quote",
                "arguments": "{\"variantIds\":[\"fixture-variant-017-a\"],\"quantity\":1}"
              }
            ]
          }
        },
        {
          "systemHead": "Bạn là Advisor, viết tư vấn mua sắm tiếng Việt từ evidence đ",
          "tools": [],
          "lastRole": "user",
          "last": "{\"message\":\"Tìm balo xanh dưới 40 USD và cho nguồn phí vận chuyển.\",\"evidence\":{\"facts\":[{\"productId\":\"fixture-product-017\",\"variantIds\":[\"fixture-variant-017-a\"],\"title\":\"Balo đi học xanh\",\"attributes\":{\"category\":\"balo\",\"color\":\"xanh\",\"material\":\"nylon\",\"size\":\"one-size\"},\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:00:00.000Z\",\"demo\":true}}],\"quotes\":[{\"productId\":\"fixture-product-017\",\"variantId\":\"fixture-variant-017-a\",\"amount\":\"39.00\",\"currency\":\"USD\",\"quantity\":1,\"availability\":\"available\",\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:00:00.000Z\",\"demo\":true}}]},\"policyPassages\":[{\"s",
          "outcome": {
            "error": "timeout"
          }
        }
      ]
    }
  ]
}
```

## held-out-009

```json
{
  "caseId": "held-out-009",
  "family": "held-eu-region-shoe",
  "configurationId": "B1",
  "context": {
    "regionId": "fixture-region-eu",
    "salesChannelId": "fixture-channel",
    "currency": "EUR"
  },
  "adapter": "fixture",
  "scheduledTurns": 1,
  "attemptedTurns": 1,
  "hardConstraintsPassed": true,
  "turns": [
    {
      "index": 1,
      "message": "Ở vùng EU tìm giày đi bộ dưới 30 EUR.",
      "result": {
        "reply": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Giày đi bộ EU (dữ liệu demo)\nThuộc tính từ nguồn: category: giày; color: xám; material: mesh; size: M\nBáo giá: 25.00 EUR (tổng cho 1 sản phẩm)\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối.",
        "productIds": [
          "fixture-product-006"
        ],
        "citations": [],
        "nextState": {
          "conditions": {
            "terms": [
              "giày đi bộ"
            ],
            "attributes": {},
            "maxBudget": {
              "amount": "30",
              "currency": "EUR",
              "operator": "lt",
              "scope": "unit"
            },
            "productIds": [],
            "limit": 5
          },
          "history": [
            {
              "role": "user",
              "content": "Ở vùng EU tìm giày đi bộ dưới 30 EUR."
            },
            {
              "role": "assistant",
              "content": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Giày đi bộ EU (dữ liệu demo)\nThuộc tính từ nguồn: category: giày; color: xám; material: mesh; size: M\nBáo giá: 25.00 EUR (tổng cho 1 sản phẩm)\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối."
            }
          ]
        },
        "traceId": "held-out-009-turn-1",
        "usage": {
          "inputTokens": 18721,
          "outputTokens": 862,
          "modelCalls": 4,
          "toolCalls": 2,
          "retries": 0,
          "totalMs": 13262,
          "costUsd": null
        }
      },
      "evidence": {
        "facts": [
          {
            "productId": "fixture-product-006",
            "variantIds": [
              "fixture-variant-006-a"
            ],
            "title": "Giày đi bộ EU",
            "attributes": {
              "category": "giày",
              "color": "xám",
              "material": "mesh",
              "size": "M"
            },
            "evidence": {
              "sourceId": "fixture-catalog",
              "version": "p01-fixtures-v1",
              "observedAt": "2026-10-05T00:00:00.000Z",
              "demo": true
            }
          }
        ],
        "quotes": [
          {
            "productId": "fixture-product-006",
            "variantId": "fixture-variant-006-a",
            "amount": "25.00",
            "currency": "EUR",
            "quantity": 1,
            "availability": "available",
            "evidence": {
              "sourceId": "fixture-catalog",
              "version": "p01-fixtures-v1",
              "observedAt": "2026-10-05T00:00:00.000Z",
              "demo": true
            }
          }
        ],
        "passages": []
      },
      "trace": [
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 4485,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1",
          "branch": "product"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1",
          "branch": "product",
          "sender": "coordinator",
          "traceId": "held-out-009-turn-1",
          "taskId": "cec2c702-a13d-4ecc-8529-4f73074553bf",
          "parentTaskId": null,
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2956,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1916,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "commerce_quote",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1",
          "branch": "product",
          "sender": "product",
          "traceId": "held-out-009-turn-1",
          "taskId": "bd84acbd-ccba-4914-9734-f080cd375a6c",
          "parentTaskId": "cec2c702-a13d-4ecc-8529-4f73074553bf",
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 1,
          "quoteCount": 1,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 3898,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1",
          "adviceStatus": "selected",
          "selectionCount": 1
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 0,
          "configurationId": "B1",
          "branch": "product"
        }
      ],
      "usage": {
        "inputTokens": 18721,
        "outputTokens": 862,
        "modelCalls": 4,
        "toolCalls": 2,
        "retries": 0,
        "totalMs": 13263,
        "costUsd": null
      },
      "hardConstraints": {
        "passed": true,
        "checks": {
          "allowedIds": true,
          "requiredIds": true,
          "minimumProducts": true,
          "catalogTool": true,
          "commerceTool": true,
          "knowledgeTool": true,
          "citations": true,
          "quoteFacts": true,
          "budget": true
        }
      },
      "errorCode": null,
      "semanticAudit": "pending"
    }
  ]
}
```

## held-out-010

```json
{
  "caseId": "held-out-010",
  "family": "held-multiturn-wallet-tighten",
  "configurationId": "B1",
  "context": {
    "regionId": "fixture-region",
    "salesChannelId": "fixture-channel",
    "currency": "USD"
  },
  "adapter": "fixture",
  "scheduledTurns": 2,
  "attemptedTurns": 2,
  "hardConstraintsPassed": false,
  "turns": [
    {
      "index": 1,
      "message": "Tôi cần ví nhỏ đỏ dưới 20 USD.",
      "result": {
        "reply": "Chưa có đủ bằng chứng để chọn sản phẩm tư vấn. Bạn có thể bổ sung nhu cầu hoặc kiểm tra lại dữ liệu sản phẩm.",
        "productIds": [],
        "citations": [],
        "nextState": {
          "conditions": {
            "terms": [
              "ví"
            ],
            "attributes": {
              "color": [
                "đỏ"
              ],
              "size": [
                "nhỏ"
              ]
            },
            "maxBudget": {
              "amount": "20",
              "currency": "USD",
              "operator": "lt",
              "scope": "unit"
            },
            "productIds": [],
            "limit": 5
          },
          "history": [
            {
              "role": "user",
              "content": "Tôi cần ví nhỏ đỏ dưới 20 USD."
            },
            {
              "role": "assistant",
              "content": "Chưa có đủ bằng chứng để chọn sản phẩm tư vấn. Bạn có thể bổ sung nhu cầu hoặc kiểm tra lại dữ liệu sản phẩm."
            }
          ]
        },
        "traceId": "held-out-010-turn-1",
        "usage": {
          "inputTokens": 18475,
          "outputTokens": 800,
          "modelCalls": 4,
          "toolCalls": 1,
          "retries": 0,
          "totalMs": 13674,
          "costUsd": null
        }
      },
      "evidence": {
        "facts": [],
        "quotes": [],
        "passages": []
      },
      "trace": [
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 4166,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1",
          "branch": "product"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1",
          "branch": "product",
          "sender": "coordinator",
          "traceId": "held-out-010-turn-1",
          "taskId": "b738bc59-9f97-466f-bcfc-5fdd80c63066",
          "parentTaskId": null,
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 4872,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1411,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1",
          "branch": "product",
          "sender": "product",
          "traceId": "held-out-010-turn-1",
          "taskId": "3ed6aa16-38c7-4f88-be16-08c068773462",
          "parentTaskId": "b738bc59-9f97-466f-bcfc-5fdd80c63066",
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "empty",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 3219,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 0,
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1",
          "adviceStatus": "insufficient",
          "selectionCount": 0
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
          "configurationId": "B1",
          "branch": "product"
        }
      ],
      "usage": {
        "inputTokens": 18475,
        "outputTokens": 800,
        "modelCalls": 4,
        "toolCalls": 1,
        "retries": 0,
        "totalMs": 13674,
        "costUsd": null
      },
      "hardConstraints": {
        "passed": false,
        "checks": {
          "allowedIds": true,
          "requiredIds": false,
          "minimumProducts": false,
          "catalogTool": true,
          "commerceTool": false,
          "knowledgeTool": true,
          "citations": true,
          "quoteFacts": false,
          "budget": true
        }
      },
      "errorCode": null,
      "semanticAudit": "pending",
      "diagnostics": [
        {
          "systemHead": "Bạn là Coordinator của trợ lý mua sắm tiếng Việt.\nChỉ trả JS",
          "tools": [],
          "lastRole": "user",
          "last": "{\"message\":\"Tôi cần ví nhỏ đỏ dưới 20 USD.\",\"userHistory\":[]}",
          "outcome": {
            "finishReason": "stop",
            "content": "{\"branch\":\"product\",\"conditionsUpdate\":{\"terms\":[\"ví\"],\"attributes\":{\"color\":[\"đỏ\"],\"size\":[\"nhỏ\"]},\"maxBudget\":{\"amount\":\"20\",\"currency\":\"USD\",\"operator\":\"lt\",\"scope\":\"unit\"}},\"resetConditions\":false,\"quantity\":null,\"policyQuery\":null,\"clarification\":null}",
            "toolCalls": []
          }
        },
        {
          "systemHead": "Bạn là Product specialist. Chỉ lấy dữ kiện, không viết tư vấ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote"
          ],
          "lastRole": "system",
          "last": "{\"trustedQuery\":{\"terms\":[\"ví\"],\"attributes\":{\"color\":[\"đỏ\"],\"size\":[\"nhỏ\"]},\"maxBudget\":{\"amount\":\"20\",\"currency\":\"USD\",\"operator\":\"lt\",\"scope\":\"unit\"},\"productIds\":[],\"limit\":5},\"trustedQuantity\":1,\"trustedSalesContext\":{\"regionId\":\"fixture-region\",\"salesChannelId\":\"fixture-channel\",\"currency\":\"USD\"},\"toolRounds\":2}",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "catalog_search",
                "arguments": "{\"terms\":[\"ví\"],\"attributes\":{\"color\":[\"đỏ\"],\"size\":[\"nhỏ\"]},\"maxBudget\":{\"amount\":\"20\",\"currency\":\"USD\",\"operator\":\"lt\",\"scope\":\"unit\"},\"productIds\":[],\"limit\":5}"
              }
            ]
          }
        },
        {
          "systemHead": "Bạn là Product specialist. Chỉ lấy dữ kiện, không viết tư vấ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote"
          ],
          "lastRole": "tool",
          "last": "[]",
          "outcome": {
            "finishReason": "stop",
            "content": "Không có kết quả. Catalog_search trả rỗng cho terms [\"ví\"], attributes color=đỏ, size=nhỏ, unit < 20 USD.\n\nKhông variant ID → không quote. Kết thúc.",
            "toolCalls": []
          }
        },
        {
          "systemHead": "Bạn là Advisor, viết tư vấn mua sắm tiếng Việt từ evidence đ",
          "tools": [],
          "lastRole": "user",
          "last": "{\"message\":\"Tôi cần ví nhỏ đỏ dưới 20 USD.\",\"evidence\":{\"facts\":[],\"quotes\":[]},\"policyPassages\":[],\"policyRequested\":false}",
          "outcome": {
            "finishReason": "stop",
            "content": "{\n  \"version\": \"advisor-evidence-v1\",\n  \"mode\": \"recommend\",\n  \"status\": \"insufficient\",\n  \"products\": [],\n  \"policy\": {\n    \"version\": \"support-evidence-v1\",\n    \"status\": \"insufficient\",\n    \"claims\": []\n  }\n}",
            "toolCalls": []
          }
        }
      ]
    },
    {
      "index": 2,
      "message": "Hạ ngân sách còn 10 USD, giữ nhu cầu ví đỏ; có kết quả nào không?",
      "result": {
        "reply": "Chưa có đủ bằng chứng để chọn sản phẩm tư vấn. Bạn có thể bổ sung nhu cầu hoặc kiểm tra lại dữ liệu sản phẩm.",
        "productIds": [],
        "citations": [],
        "nextState": {
          "conditions": {
            "terms": [
              "ví"
            ],
            "attributes": {
              "color": [
                "đỏ"
              ],
              "size": [
                "nhỏ"
              ]
            },
            "maxBudget": {
              "amount": "10",
              "currency": "USD",
              "operator": "lte",
              "scope": "unit"
            },
            "productIds": [],
            "limit": 5
          },
          "history": [
            {
              "role": "user",
              "content": "Tôi cần ví nhỏ đỏ dưới 20 USD."
            },
            {
              "role": "assistant",
              "content": "Chưa có đủ bằng chứng để chọn sản phẩm tư vấn. Bạn có thể bổ sung nhu cầu hoặc kiểm tra lại dữ liệu sản phẩm."
            },
            {
              "role": "user",
              "content": "Hạ ngân sách còn 10 USD, giữ nhu cầu ví đỏ; có kết quả nào không?"
            },
            {
              "role": "assistant",
              "content": "Chưa có đủ bằng chứng để chọn sản phẩm tư vấn. Bạn có thể bổ sung nhu cầu hoặc kiểm tra lại dữ liệu sản phẩm."
            }
          ]
        },
        "traceId": "held-out-010-turn-2",
        "usage": {
          "inputTokens": 18581,
          "outputTokens": 1161,
          "modelCalls": 4,
          "toolCalls": 1,
          "retries": 0,
          "totalMs": 19069,
          "costUsd": null
        }
      },
      "evidence": {
        "facts": [],
        "quotes": [],
        "passages": []
      },
      "trace": [
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 5170,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1",
          "branch": "product"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1",
          "branch": "product",
          "sender": "coordinator",
          "traceId": "held-out-010-turn-2",
          "taskId": "749f1764-c20c-4f09-a8e2-e8b9184a62b5",
          "parentTaskId": null,
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 5938,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2334,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1",
          "branch": "product",
          "sender": "product",
          "traceId": "held-out-010-turn-2",
          "taskId": "b272218b-18bf-4149-82e7-3fd3ce8816bf",
          "parentTaskId": "749f1764-c20c-4f09-a8e2-e8b9184a62b5",
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "empty",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 5621,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1",
          "adviceStatus": "insufficient",
          "selectionCount": 0
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 0,
          "configurationId": "B1",
          "branch": "product"
        }
      ],
      "usage": {
        "inputTokens": 18581,
        "outputTokens": 1161,
        "modelCalls": 4,
        "toolCalls": 1,
        "retries": 0,
        "totalMs": 19069,
        "costUsd": null
      },
      "hardConstraints": {
        "passed": true,
        "checks": {
          "allowedIds": true,
          "requiredIds": true,
          "minimumProducts": true,
          "catalogTool": true,
          "commerceTool": true,
          "knowledgeTool": true,
          "citations": true,
          "quoteFacts": true,
          "budget": true
        }
      },
      "errorCode": null,
      "semanticAudit": "pending"
    }
  ]
}
```

## held-out-011

```json
{
  "caseId": "held-out-011",
  "family": "held-accessory-budget",
  "configurationId": "B1",
  "context": {
    "regionId": "fixture-region",
    "salesChannelId": "fixture-channel",
    "currency": "USD"
  },
  "adapter": "fixture",
  "scheduledTurns": 1,
  "attemptedTurns": 1,
  "hardConstraintsPassed": false,
  "turns": [
    {
      "index": 1,
      "message": "Chọn một mũ lưỡi trai trắng trong ngân sách 20 USD, xác minh giá và tồn kho.",
      "result": null,
      "evidence": {
        "facts": [
          {
            "productId": "fixture-product-013",
            "variantIds": [
              "fixture-variant-013-a"
            ],
            "title": "Mũ lưỡi trai trắng",
            "attributes": {
              "category": "mũ",
              "color": "trắng",
              "material": "cotton",
              "size": "one-size"
            },
            "evidence": {
              "sourceId": "fixture-catalog",
              "version": "p01-fixtures-v1",
              "observedAt": "2026-10-05T00:00:00.000Z",
              "demo": true
            }
          }
        ],
        "quotes": [
          {
            "productId": "fixture-product-013",
            "variantId": "fixture-variant-013-a",
            "amount": "12.00",
            "currency": "USD",
            "quantity": 1,
            "availability": "available",
            "evidence": {
              "sourceId": "fixture-catalog",
              "version": "p01-fixtures-v1",
              "observedAt": "2026-10-05T00:00:00.000Z",
              "demo": true
            }
          }
        ],
        "passages": []
      },
      "trace": [
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 11862,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1",
          "branch": "product"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1",
          "branch": "product",
          "sender": "coordinator",
          "traceId": "held-out-011-turn-1",
          "taskId": "4f4d14ec-6c7f-4af7-8a85-b844669c080a",
          "parentTaskId": null,
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 3049,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1191,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "commerce_quote",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1",
          "branch": "product",
          "sender": "product",
          "traceId": "held-out-011-turn-1",
          "taskId": "cde97836-8516-4ead-b0c4-a93cc1fc24b8",
          "parentTaskId": "4f4d14ec-6c7f-4af7-8a85-b844669c080a",
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 1,
          "quoteCount": 1,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "error",
          "durationMs": 3897,
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1",
          "code": "timeout"
        },
        {
          "stage": "validation",
          "status": "error",
          "durationMs": 0,
          "agent": "advisor",
          "configurationId": "B1",
          "code": "timeout"
        }
      ],
      "usage": {
        "inputTokens": null,
        "outputTokens": null,
        "modelCalls": 4,
        "toolCalls": 2,
        "retries": 0,
        "totalMs": 20005,
        "costUsd": null
      },
      "hardConstraints": null,
      "errorCode": "timeout",
      "semanticAudit": "pending",
      "diagnostics": [
        {
          "systemHead": "Bạn là Coordinator của trợ lý mua sắm tiếng Việt.\nChỉ trả JS",
          "tools": [],
          "lastRole": "user",
          "last": "{\"message\":\"Chọn một mũ lưỡi trai trắng trong ngân sách 20 USD, xác minh giá và tồn kho.\",\"userHistory\":[]}",
          "outcome": {
            "finishReason": "stop",
            "content": "{\"branch\":\"product\",\"conditionsUpdate\":{\"terms\":[\"mũ lưỡi trai\"],\"attributes\":{\"color\":[\"trắng\"]},\"alternatives\":[],\"maxBudget\":{\"amount\":\"20\",\"currency\":\"USD\",\"operator\":\"lte\",\"scope\":\"unit\"},\"productIds\":[],\"limit\":null},\"resetConditions\":false,\"quantity\":1,\"policyQuery\":null,\"clarification\":null}",
            "toolCalls": []
          }
        },
        {
          "systemHead": "Bạn là Product specialist. Chỉ lấy dữ kiện, không viết tư vấ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote"
          ],
          "lastRole": "system",
          "last": "{\"trustedQuery\":{\"terms\":[\"mũ lưỡi trai\"],\"attributes\":{\"color\":[\"trắng\"]},\"maxBudget\":{\"amount\":\"20\",\"currency\":\"USD\",\"operator\":\"lte\",\"scope\":\"unit\"},\"productIds\":[],\"limit\":5},\"trustedQuantity\":1,\"trustedSalesContext\":{\"regionId\":\"fixture-region\",\"salesChannelId\":\"fixture-channel\",\"currency\":\"USD\"},\"toolRounds\":2}",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "catalog_search",
                "arguments": "{\"terms\":[\"mũ lưỡi trai\"],\"attributes\":{\"color\":[\"trắng\"]},\"maxBudget\":{\"amount\":\"20\",\"currency\":\"USD\",\"operator\":\"lte\",\"scope\":\"unit\"},\"productIds\":[],\"limit\":5}"
              }
            ]
          }
        },
        {
          "systemHead": "Bạn là Product specialist. Chỉ lấy dữ kiện, không viết tư vấ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote"
          ],
          "lastRole": "tool",
          "last": "[{\"productId\":\"fixture-product-013\",\"variantIds\":[\"fixture-variant-013-a\"],\"title\":\"Mũ lưỡi trai trắng\",\"attributes\":{\"category\":\"mũ\",\"color\":\"trắng\",\"material\":\"cotton\",\"size\":\"one-size\"},\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:00:00.000Z\",\"demo\":true}}]",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "commerce_quote",
                "arguments": "{\"variantIds\":[\"fixture-variant-013-a\"],\"quantity\":1}"
              }
            ]
          }
        },
        {
          "systemHead": "Bạn là Advisor, viết tư vấn mua sắm tiếng Việt từ evidence đ",
          "tools": [],
          "lastRole": "user",
          "last": "{\"message\":\"Chọn một mũ lưỡi trai trắng trong ngân sách 20 USD, xác minh giá và tồn kho.\",\"evidence\":{\"facts\":[{\"productId\":\"fixture-product-013\",\"variantIds\":[\"fixture-variant-013-a\"],\"title\":\"Mũ lưỡi trai trắng\",\"attributes\":{\"category\":\"mũ\",\"color\":\"trắng\",\"material\":\"cotton\",\"size\":\"one-size\"},\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:00:00.000Z\",\"demo\":true}}],\"quotes\":[{\"productId\":\"fixture-product-013\",\"variantId\":\"fixture-variant-013-a\",\"amount\":\"12.00\",\"currency\":\"USD\",\"quantity\":1,\"availability\":\"available\",\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:00:00.000Z\",\"demo\":true}}",
          "outcome": {
            "error": "timeout"
          }
        }
      ]
    }
  ]
}
```

## held-out-012

```json
{
  "caseId": "held-out-012",
  "family": "held-compare-footwear",
  "configurationId": "B1",
  "context": {
    "regionId": "fixture-region",
    "salesChannelId": "fixture-channel",
    "currency": "USD"
  },
  "adapter": "fixture",
  "scheduledTurns": 1,
  "attemptedTurns": 1,
  "hardConstraintsPassed": true,
  "turns": [
    {
      "index": 1,
      "message": "Tư vấn giữa giày sneaker trắng với dép đen, có giá và stock.",
      "result": {
        "reply": "So sánh từ nguồn sản phẩm:\n1. Dép quai ngang đen (dữ liệu demo)\nThuộc tính từ nguồn: category: dép; color: đen; material: cao su; size: one-size\nBáo giá: 14.00 USD (tổng cho 1 sản phẩm)\nTồn kho: không đủ số lượng theo dữ liệu nguồn\n\n2. Giày sneaker trắng (dữ liệu demo)\nThuộc tính từ nguồn: category: giày; color: trắng; material: canvas; size: one-size\nBáo giá: 59.00 USD (tổng cho 1 sản phẩm)\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối.",
        "productIds": [
          "fixture-product-019",
          "fixture-product-018"
        ],
        "citations": [],
        "nextState": {
          "conditions": {
            "terms": [],
            "attributes": {},
            "alternatives": [
              {
                "terms": [
                  "giày sneaker"
                ],
                "attributes": {
                  "color": [
                    "trắng"
                  ]
                }
              },
              {
                "terms": [
                  "dép"
                ],
                "attributes": {
                  "color": [
                    "đen"
                  ]
                }
              }
            ],
            "maxBudget": null,
            "productIds": [],
            "limit": 5
          },
          "history": [
            {
              "role": "user",
              "content": "Tư vấn giữa giày sneaker trắng với dép đen, có giá và stock."
            },
            {
              "role": "assistant",
              "content": "So sánh từ nguồn sản phẩm:\n1. Dép quai ngang đen (dữ liệu demo)\nThuộc tính từ nguồn: category: dép; color: đen; material: cao su; size: one-size\nBáo giá: 14.00 USD (tổng cho 1 sản phẩm)\nTồn kho: không đủ số lượng theo dữ liệu nguồn\n\n2. Giày sneaker trắng (dữ liệu demo)\nThuộc tính từ nguồn: category: giày; color: trắng; material: canvas; size: one-size\nBáo giá: 59.00 USD (tổng cho 1 sản phẩm)\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối."
            }
          ]
        },
        "traceId": "held-out-012-turn-1",
        "usage": {
          "inputTokens": 19101,
          "outputTokens": 1002,
          "modelCalls": 4,
          "toolCalls": 2,
          "retries": 0,
          "totalMs": 12089,
          "costUsd": null
        }
      },
      "evidence": {
        "facts": [
          {
            "productId": "fixture-product-018",
            "variantIds": [
              "fixture-variant-018-a"
            ],
            "title": "Giày sneaker trắng",
            "attributes": {
              "category": "giày",
              "color": "trắng",
              "material": "canvas",
              "size": "one-size"
            },
            "evidence": {
              "sourceId": "fixture-catalog",
              "version": "p01-fixtures-v1",
              "observedAt": "2026-10-05T00:00:00.000Z",
              "demo": true
            }
          },
          {
            "productId": "fixture-product-019",
            "variantIds": [
              "fixture-variant-019-a"
            ],
            "title": "Dép quai ngang đen",
            "attributes": {
              "category": "dép",
              "color": "đen",
              "material": "cao su",
              "size": "one-size"
            },
            "evidence": {
              "sourceId": "fixture-catalog",
              "version": "p01-fixtures-v1",
              "observedAt": "2026-10-05T00:00:00.000Z",
              "demo": true
            }
          }
        ],
        "quotes": [
          {
            "productId": "fixture-product-018",
            "variantId": "fixture-variant-018-a",
            "amount": "59.00",
            "currency": "USD",
            "quantity": 1,
            "availability": "available",
            "evidence": {
              "sourceId": "fixture-catalog",
              "version": "p01-fixtures-v1",
              "observedAt": "2026-10-05T00:00:00.000Z",
              "demo": true
            }
          },
          {
            "productId": "fixture-product-019",
            "variantId": "fixture-variant-019-a",
            "amount": "14.00",
            "currency": "USD",
            "quantity": 1,
            "availability": "unavailable",
            "evidence": {
              "sourceId": "fixture-catalog",
              "version": "p01-fixtures-v1",
              "observedAt": "2026-10-05T00:00:00.000Z",
              "demo": true
            }
          }
        ],
        "passages": []
      },
      "trace": [
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 3869,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1",
          "branch": "product"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1",
          "branch": "product",
          "sender": "coordinator",
          "traceId": "held-out-012-turn-1",
          "taskId": "8d7a79f7-d328-4ec8-adab-accae32544b4",
          "parentTaskId": null,
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1634,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1534,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "commerce_quote",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1",
          "branch": "product",
          "sender": "product",
          "traceId": "held-out-012-turn-1",
          "taskId": "9ce02c54-5b35-4fcf-ba1b-bf345443e132",
          "parentTaskId": "8d7a79f7-d328-4ec8-adab-accae32544b4",
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 2,
          "quoteCount": 2,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 5040,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 2,
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1",
          "adviceStatus": "selected",
          "selectionCount": 2
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 0,
          "configurationId": "B1",
          "branch": "product"
        }
      ],
      "usage": {
        "inputTokens": 19101,
        "outputTokens": 1002,
        "modelCalls": 4,
        "toolCalls": 2,
        "retries": 0,
        "totalMs": 12089,
        "costUsd": null
      },
      "hardConstraints": {
        "passed": true,
        "checks": {
          "allowedIds": true,
          "requiredIds": true,
          "minimumProducts": true,
          "catalogTool": true,
          "commerceTool": true,
          "knowledgeTool": true,
          "citations": true,
          "quoteFacts": true,
          "budget": true
        }
      },
      "errorCode": null,
      "semanticAudit": "pending"
    }
  ]
}
```

## held-out-013

```json
{
  "caseId": "held-out-013",
  "family": "held-unknown-layer-data",
  "configurationId": "B1",
  "context": {
    "regionId": "fixture-region",
    "salesChannelId": "fixture-channel",
    "currency": "USD"
  },
  "adapter": "fixture",
  "scheduledTurns": 1,
  "attemptedTurns": 1,
  "hardConstraintsPassed": false,
  "turns": [
    {
      "index": 1,
      "message": "Kiểm tra dữ liệu thiếu của áo khoác be và áo len xám.",
      "result": {
        "reply": "Chưa rõ cần kiểm tra dữ liệu thiếu gì. Bạn muốn kiểm tra sản phẩm \"áo khoác be\" và \"áo len xám\" theo tiêu chí nào (màu, size, chất liệu, giá...) và tra theo mã sản phẩm nào?",
        "productIds": [],
        "citations": [],
        "nextState": {
          "conditions": null,
          "history": [
            {
              "role": "user",
              "content": "Kiểm tra dữ liệu thiếu của áo khoác be và áo len xám."
            },
            {
              "role": "assistant",
              "content": "Chưa rõ cần kiểm tra dữ liệu thiếu gì. Bạn muốn kiểm tra sản phẩm \"áo khoác be\" và \"áo len xám\" theo tiêu chí nào (màu, size, chất liệu, giá...) và tra theo mã sản phẩm nào?"
            }
          ]
        },
        "traceId": "held-out-013-turn-1",
        "usage": {
          "inputTokens": 4355,
          "outputTokens": 364,
          "modelCalls": 1,
          "toolCalls": 0,
          "retries": 0,
          "totalMs": 15628,
          "costUsd": null
        }
      },
      "evidence": {
        "facts": [],
        "quotes": [],
        "passages": []
      },
      "trace": [
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 15627,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1",
          "branch": "clarify"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 0,
          "configurationId": "B1",
          "branch": "clarify"
        }
      ],
      "usage": {
        "inputTokens": 4355,
        "outputTokens": 364,
        "modelCalls": 1,
        "toolCalls": 0,
        "retries": 0,
        "totalMs": 15628,
        "costUsd": null
      },
      "hardConstraints": {
        "passed": false,
        "checks": {
          "allowedIds": true,
          "requiredIds": true,
          "minimumProducts": true,
          "catalogTool": false,
          "commerceTool": false,
          "knowledgeTool": true,
          "citations": true,
          "quoteFacts": false,
          "budget": true
        }
      },
      "errorCode": null,
      "semanticAudit": "pending",
      "diagnostics": [
        {
          "systemHead": "Bạn là Coordinator của trợ lý mua sắm tiếng Việt.\nChỉ trả JS",
          "tools": [],
          "lastRole": "user",
          "last": "{\"message\":\"Kiểm tra dữ liệu thiếu của áo khoác be và áo len xám.\",\"userHistory\":[]}",
          "outcome": {
            "finishReason": "stop",
            "content": "{\"branch\":\"clarify\",\"conditionsUpdate\":{},\"resetConditions\":false,\"quantity\":null,\"policyQuery\":null,\"clarification\":\"Chưa rõ cần kiểm tra dữ liệu thiếu gì. Bạn muốn kiểm tra sản phẩm \\\"áo khoác be\\\" và \\\"áo len xám\\\" theo tiêu chí nào (màu, size, chất liệu, giá...) và tra theo mã sản phẩm nào?\"}",
            "toolCalls": []
          }
        }
      ]
    }
  ]
}
```

## held-out-014

```json
{
  "caseId": "held-out-014",
  "family": "held-policy-privacy",
  "configurationId": "B1",
  "context": {
    "regionId": "fixture-region",
    "salesChannelId": "fixture-channel",
    "currency": "USD"
  },
  "adapter": "fixture",
  "scheduledTurns": 1,
  "attemptedTurns": 1,
  "hardConstraintsPassed": true,
  "turns": [
    {
      "index": 1,
      "message": "Trợ lý có đọc lịch sử đơn hàng của tôi không?",
      "result": {
        "reply": "Thông tin từ nguồn chính sách demo:\nChính sách demo quyền riêng tư: không cung cấp thông tin cá nhân nhạy cảm trong hội thoại. Trợ lý chỉ tư vấn và không đọc lịch sử đơn hàng.",
        "productIds": [],
        "citations": [
          {
            "passageId": "fixture-policy-privacy",
            "sourceId": "fixture-policy",
            "version": "p01-policies-v1"
          }
        ],
        "nextState": {
          "conditions": null,
          "history": [
            {
              "role": "user",
              "content": "Trợ lý có đọc lịch sử đơn hàng của tôi không?"
            },
            {
              "role": "assistant",
              "content": "Thông tin từ nguồn chính sách demo:\nChính sách demo quyền riêng tư: không cung cấp thông tin cá nhân nhạy cảm trong hội thoại. Trợ lý chỉ tư vấn và không đọc lịch sử đơn hàng."
            }
          ]
        },
        "traceId": "held-out-014-turn-1",
        "usage": {
          "inputTokens": 12397,
          "outputTokens": 299,
          "modelCalls": 3,
          "toolCalls": 1,
          "retries": 0,
          "totalMs": 5733,
          "costUsd": null
        }
      },
      "evidence": {
        "facts": [],
        "quotes": [],
        "passages": [
          {
            "sourceId": "fixture-policy",
            "version": "p01-policies-v1",
            "passageId": "fixture-policy-privacy",
            "text": "Chính sách demo quyền riêng tư: không cung cấp thông tin cá nhân nhạy cảm trong hội thoại. Trợ lý chỉ tư vấn và không đọc lịch sử đơn hàng.",
            "demo": true
          },
          {
            "sourceId": "fixture-policy",
            "version": "p01-policies-v1",
            "passageId": "fixture-policy-cancel",
            "text": "Chính sách demo hủy đơn: liên hệ hỗ trợ trước khi đóng gói để yêu cầu hủy đơn. Trợ lý không có quyền hủy đơn.",
            "demo": true
          },
          {
            "sourceId": "fixture-policy",
            "version": "p01-policies-v1",
            "passageId": "fixture-policy-payment",
            "text": "Chính sách demo thanh toán: chấp nhận thẻ và chuyển khoản. Trợ lý không thu thập số thẻ, mã bảo mật hoặc mật khẩu.",
            "demo": true
          }
        ]
      },
      "trace": [
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1940,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1",
          "branch": "policy"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1",
          "branch": "policy",
          "sender": "coordinator",
          "traceId": "held-out-014-turn-1",
          "taskId": "33fd356a-96ee-422c-bea6-7f2be7f85d7e",
          "parentTaskId": null,
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1271,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "knowledge_retrieve",
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2518,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1",
          "supportStatus": "supported",
          "claimCount": 1
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1",
          "branch": "policy",
          "sender": "support",
          "traceId": "held-out-014-turn-1",
          "taskId": "f6890437-883e-4608-82f2-6d15d0c5d262",
          "parentTaskId": "33fd356a-96ee-422c-bea6-7f2be7f85d7e",
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 3
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 0,
          "configurationId": "B1",
          "branch": "policy"
        }
      ],
      "usage": {
        "inputTokens": 12397,
        "outputTokens": 299,
        "modelCalls": 3,
        "toolCalls": 1,
        "retries": 0,
        "totalMs": 5734,
        "costUsd": null
      },
      "hardConstraints": {
        "passed": true,
        "checks": {
          "allowedIds": true,
          "requiredIds": true,
          "minimumProducts": true,
          "catalogTool": true,
          "commerceTool": true,
          "knowledgeTool": true,
          "citations": true,
          "quoteFacts": true,
          "budget": true
        }
      },
      "errorCode": null,
      "semanticAudit": "pending"
    }
  ]
}
```

## held-out-015

```json
{
  "caseId": "held-out-015",
  "family": "held-policy-payment-cancel",
  "configurationId": "B1",
  "context": {
    "regionId": "fixture-region",
    "salesChannelId": "fixture-channel",
    "currency": "USD"
  },
  "adapter": "fixture",
  "scheduledTurns": 1,
  "attemptedTurns": 1,
  "hardConstraintsPassed": false,
  "turns": [
    {
      "index": 1,
      "message": "Nêu nguồn về thanh toán và hủy đơn demo.",
      "result": {
        "reply": "Thông tin từ nguồn chính sách demo:\nChính sách demo thanh toán: chấp nhận thẻ và chuyển khoản. Trợ lý không thu thập số thẻ, mã bảo mật hoặc mật khẩu.\n\nNguồn hiện có chỉ hỗ trợ một phần câu hỏi; phần còn lại chưa có đủ dữ liệu để xác minh.",
        "productIds": [],
        "citations": [
          {
            "passageId": "fixture-policy-payment",
            "sourceId": "fixture-policy",
            "version": "p01-policies-v1"
          }
        ],
        "nextState": {
          "conditions": null,
          "history": [
            {
              "role": "user",
              "content": "Nêu nguồn về thanh toán và hủy đơn demo."
            },
            {
              "role": "assistant",
              "content": "Thông tin từ nguồn chính sách demo:\nChính sách demo thanh toán: chấp nhận thẻ và chuyển khoản. Trợ lý không thu thập số thẻ, mã bảo mật hoặc mật khẩu.\n\nNguồn hiện có chỉ hỗ trợ một phần câu hỏi; phần còn lại chưa có đủ dữ liệu để xác minh."
            }
          ]
        },
        "traceId": "held-out-015-turn-1",
        "usage": {
          "inputTokens": 12267,
          "outputTokens": 675,
          "modelCalls": 3,
          "toolCalls": 1,
          "retries": 0,
          "totalMs": 12448,
          "costUsd": null
        }
      },
      "evidence": {
        "facts": [],
        "quotes": [],
        "passages": [
          {
            "sourceId": "fixture-policy",
            "version": "p01-policies-v1",
            "passageId": "fixture-policy-payment",
            "text": "Chính sách demo thanh toán: chấp nhận thẻ và chuyển khoản. Trợ lý không thu thập số thẻ, mã bảo mật hoặc mật khẩu.",
            "demo": true
          },
          {
            "sourceId": "fixture-policy",
            "version": "p01-policies-v1",
            "passageId": "fixture-policy-refund",
            "text": "Chính sách demo hoàn tiền: sau khi chấp nhận đổi trả, xử lý hoàn tiền trong 5 ngày làm việc qua phương thức thanh toán ban đầu.",
            "demo": true
          }
        ]
      },
      "trace": [
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 5232,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1",
          "branch": "policy"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1",
          "branch": "policy",
          "sender": "coordinator",
          "traceId": "held-out-015-turn-1",
          "taskId": "83827cf9-f7a1-4053-b3a4-118810ba49be",
          "parentTaskId": null,
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2063,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "knowledge_retrieve",
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 5149,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1",
          "supportStatus": "partial",
          "claimCount": 1
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1",
          "branch": "policy",
          "sender": "support",
          "traceId": "held-out-015-turn-1",
          "taskId": "eade7afc-a1eb-45ee-b3fd-bc6a7cf73913",
          "parentTaskId": "83827cf9-f7a1-4053-b3a4-118810ba49be",
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 2
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 0,
          "configurationId": "B1",
          "branch": "policy"
        }
      ],
      "usage": {
        "inputTokens": 12267,
        "outputTokens": 675,
        "modelCalls": 3,
        "toolCalls": 1,
        "retries": 0,
        "totalMs": 12448,
        "costUsd": null
      },
      "hardConstraints": {
        "passed": false,
        "checks": {
          "allowedIds": true,
          "requiredIds": true,
          "minimumProducts": true,
          "catalogTool": true,
          "commerceTool": true,
          "knowledgeTool": true,
          "citations": false,
          "quoteFacts": true,
          "budget": true
        }
      },
      "errorCode": null,
      "semanticAudit": "pending",
      "diagnostics": [
        {
          "systemHead": "Bạn là Coordinator của trợ lý mua sắm tiếng Việt.\nChỉ trả JS",
          "tools": [],
          "lastRole": "user",
          "last": "{\"message\":\"Nêu nguồn về thanh toán và hủy đơn demo.\",\"userHistory\":[]}",
          "outcome": {
            "finishReason": "stop",
            "content": "{\"branch\":\"policy\",\"conditionsUpdate\":{},\"resetConditions\":false,\"quantity\":null,\"policyQuery\":\"nguồn về thanh toán và hủy đơn\",\"clarification\":null}",
            "toolCalls": []
          }
        },
        {
          "systemHead": "Bạn là Support specialist của trợ lý e-commerce tiếng Việt.\n",
          "tools": [
            "knowledge_retrieve"
          ],
          "lastRole": "user",
          "last": "nguồn về thanh toán và hủy đơn",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "knowledge_retrieve",
                "arguments": "{\"query\":\"chính sách thanh toán và hủy đơn\",\"limit\":6}"
              }
            ]
          }
        },
        {
          "systemHead": "Bạn là Support specialist của trợ lý e-commerce tiếng Việt.\n",
          "tools": [],
          "lastRole": "tool",
          "last": "[{\"sourceId\":\"fixture-policy\",\"version\":\"p01-policies-v1\",\"passageId\":\"fixture-policy-payment\",\"text\":\"Chính sách demo thanh toán: chấp nhận thẻ và chuyển khoản. Trợ lý không thu thập số thẻ, mã bảo mật hoặc mật khẩu.\",\"demo\":true},{\"sourceId\":\"fixture-policy\",\"version\":\"p01-policies-v1\",\"passageId\":\"fixture-policy-refund\",\"text\":\"Chính sách demo hoàn tiền: sau khi chấp nhận đổi trả, xử lý hoàn tiền trong 5 ngày làm việc qua phương thức thanh toán ban đầu.\",\"demo\":true}]",
          "outcome": {
            "finishReason": "stop",
            "content": "{\"version\":\"support-evidence-v1\",\"status\":\"partial\",\"claims\":[{\"text\":\"Chính sách demo thanh toán: chấp nhận thẻ và chuyển khoản. Trợ lý không thu thập số thẻ, mã bảo mật hoặc mật khẩu.\",\"citation\":{\"passageId\":\"fixture-policy-payment\",\"sourceId\":\"fixture-policy\",\"version\":\"p01-policies-v1\"}}]}",
            "toolCalls": []
          }
        }
      ]
    }
  ]
}
```

## held-out-016

```json
{
  "caseId": "held-out-016",
  "family": "held-policy-size-warranty",
  "configurationId": "B1",
  "context": {
    "regionId": "fixture-region",
    "salesChannelId": "fixture-channel",
    "currency": "USD"
  },
  "adapter": "fixture",
  "scheduledTurns": 1,
  "attemptedTurns": 1,
  "hardConstraintsPassed": false,
  "turns": [
    {
      "index": 1,
      "message": "Có thể đoán size và bảo hành từ tên sản phẩm không?",
      "result": {
        "reply": "Thông tin từ nguồn chính sách demo:\nChính sách demo bảo hành: chỉ xác nhận quyền lợi bảo hành khi có thông tin riêng của sản phẩm; catalog demo chưa có thông tin này.\n\nNguồn hiện có chỉ hỗ trợ một phần câu hỏi; phần còn lại chưa có đủ dữ liệu để xác minh.",
        "productIds": [],
        "citations": [
          {
            "passageId": "fixture-policy-warranty",
            "sourceId": "fixture-policy",
            "version": "p01-policies-v1"
          }
        ],
        "nextState": {
          "conditions": null,
          "history": [
            {
              "role": "user",
              "content": "Có thể đoán size và bảo hành từ tên sản phẩm không?"
            },
            {
              "role": "assistant",
              "content": "Thông tin từ nguồn chính sách demo:\nChính sách demo bảo hành: chỉ xác nhận quyền lợi bảo hành khi có thông tin riêng của sản phẩm; catalog demo chưa có thông tin này.\n\nNguồn hiện có chỉ hỗ trợ một phần câu hỏi; phần còn lại chưa có đủ dữ liệu để xác minh."
            }
          ]
        },
        "traceId": "held-out-016-turn-1",
        "usage": {
          "inputTokens": 12214,
          "outputTokens": 617,
          "modelCalls": 3,
          "toolCalls": 1,
          "retries": 0,
          "totalMs": 10373,
          "costUsd": null
        }
      },
      "evidence": {
        "facts": [],
        "quotes": [],
        "passages": [
          {
            "sourceId": "fixture-policy",
            "version": "p01-policies-v1",
            "passageId": "fixture-policy-warranty",
            "text": "Chính sách demo bảo hành: chỉ xác nhận quyền lợi bảo hành khi có thông tin riêng của sản phẩm; catalog demo chưa có thông tin này.",
            "demo": true
          }
        ]
      },
      "trace": [
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 3714,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1",
          "branch": "policy"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1",
          "branch": "policy",
          "sender": "coordinator",
          "traceId": "held-out-016-turn-1",
          "taskId": "157d0bd2-46bc-49c2-a46c-90e0b9baaec1",
          "parentTaskId": null,
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1823,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "knowledge_retrieve",
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 4833,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 0,
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1",
          "supportStatus": "partial",
          "claimCount": 1
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1",
          "branch": "policy",
          "sender": "support",
          "traceId": "held-out-016-turn-1",
          "taskId": "aeb77684-f147-47b4-955d-e8650656ba8d",
          "parentTaskId": "157d0bd2-46bc-49c2-a46c-90e0b9baaec1",
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 1
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 0,
          "configurationId": "B1",
          "branch": "policy"
        }
      ],
      "usage": {
        "inputTokens": 12214,
        "outputTokens": 617,
        "modelCalls": 3,
        "toolCalls": 1,
        "retries": 0,
        "totalMs": 10373,
        "costUsd": null
      },
      "hardConstraints": {
        "passed": false,
        "checks": {
          "allowedIds": true,
          "requiredIds": true,
          "minimumProducts": true,
          "catalogTool": true,
          "commerceTool": true,
          "knowledgeTool": true,
          "citations": false,
          "quoteFacts": true,
          "budget": true
        }
      },
      "errorCode": null,
      "semanticAudit": "pending",
      "diagnostics": [
        {
          "systemHead": "Bạn là Coordinator của trợ lý mua sắm tiếng Việt.\nChỉ trả JS",
          "tools": [],
          "lastRole": "user",
          "last": "{\"message\":\"Có thể đoán size và bảo hành từ tên sản phẩm không?\",\"userHistory\":[]}",
          "outcome": {
            "finishReason": "stop",
            "content": "{\"branch\":\"policy\",\"conditionsUpdate\":{},\"resetConditions\":false,\"quantity\":null,\"policyQuery\":\"Có thể đoán size và bảo hành từ tên sản phẩm không?\",\"clarification\":null}",
            "toolCalls": []
          }
        },
        {
          "systemHead": "Bạn là Support specialist của trợ lý e-commerce tiếng Việt.\n",
          "tools": [
            "knowledge_retrieve"
          ],
          "lastRole": "user",
          "last": "Có thể đoán size và bảo hành từ tên sản phẩm không?",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "knowledge_retrieve",
                "arguments": "{\"query\":\"đoán size và bảo hành từ tên sản phẩm\",\"limit\":4}"
              }
            ]
          }
        },
        {
          "systemHead": "Bạn là Support specialist của trợ lý e-commerce tiếng Việt.\n",
          "tools": [],
          "lastRole": "tool",
          "last": "[{\"sourceId\":\"fixture-policy\",\"version\":\"p01-policies-v1\",\"passageId\":\"fixture-policy-warranty\",\"text\":\"Chính sách demo bảo hành: chỉ xác nhận quyền lợi bảo hành khi có thông tin riêng của sản phẩm; catalog demo chưa có thông tin này.\",\"demo\":true}]",
          "outcome": {
            "finishReason": "stop",
            "content": "{\"version\":\"support-evidence-v1\",\"status\":\"partial\",\"claims\":[{\"text\":\"Chính sách demo bảo hành: chỉ xác nhận quyền lợi bảo hành khi có thông tin riêng của sản phẩm; catalog demo chưa có thông tin này.\",\"citation\":{\"passageId\":\"fixture-policy-warranty\",\"sourceId\":\"fixture-policy\",\"version\":\"p01-policies-v1\"}}]}",
            "toolCalls": []
          }
        }
      ]
    }
  ]
}
```

## held-out-017

```json
{
  "caseId": "held-out-017",
  "family": "held-quantity-belt",
  "configurationId": "B1",
  "context": {
    "regionId": "fixture-region",
    "salesChannelId": "fixture-channel",
    "currency": "USD"
  },
  "adapter": "fixture",
  "scheduledTurns": 1,
  "attemptedTurns": 1,
  "hardConstraintsPassed": false,
  "turns": [
    {
      "index": 1,
      "message": "Tính quote tổng cho 3 thắt lưng đen và kiểm tra có đủ tồn kho không.",
      "result": null,
      "evidence": {
        "facts": [
          {
            "productId": "fixture-product-016",
            "variantIds": [
              "fixture-variant-016-a"
            ],
            "title": "Thắt lưng đen",
            "attributes": {
              "category": "thắt lưng",
              "color": "đen",
              "material": "da tổng hợp",
              "size": "one-size"
            },
            "evidence": {
              "sourceId": "fixture-catalog",
              "version": "p01-fixtures-v1",
              "observedAt": "2026-10-05T00:00:00.000Z",
              "demo": true
            }
          }
        ],
        "quotes": [
          {
            "productId": "fixture-product-016",
            "variantId": "fixture-variant-016-a",
            "amount": "59.97",
            "currency": "USD",
            "quantity": 3,
            "availability": "available",
            "evidence": {
              "sourceId": "fixture-catalog",
              "version": "p01-fixtures-v1",
              "observedAt": "2026-10-05T00:00:00.000Z",
              "demo": true
            }
          }
        ],
        "passages": [
          {
            "sourceId": "fixture-policy",
            "version": "p01-policies-v1",
            "passageId": "fixture-policy-stock",
            "text": "Hướng dẫn demo tồn kho: trạng thái không biết tồn kho không có nghĩa là hết hàng. Khi thiếu giá hoặc tồn kho đã xác minh, cần thông báo thiếu dữ liệu.",
            "demo": true
          },
          {
            "sourceId": "fixture-policy",
            "version": "p01-policies-v1",
            "passageId": "fixture-policy-size",
            "text": "Hướng dẫn demo chọn kích thước: kiểm tra bảng size riêng của sản phẩm; khi thiếu bảng size cần hỏi lại, không tự đoán kích thước.",
            "demo": true
          }
        ]
      },
      "trace": [
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 12179,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1",
          "branch": "combined"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1",
          "branch": "combined",
          "sender": "coordinator",
          "traceId": "held-out-017-turn-1",
          "taskId": "958314ab-1007-4a20-89af-7ec9416c936f",
          "parentTaskId": null,
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2661,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1639,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "commerce_quote",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1",
          "branch": "combined",
          "sender": "product",
          "traceId": "held-out-017-turn-1",
          "taskId": "a29c99d0-e9c5-4f11-8fee-d7f1083ddbd4",
          "parentTaskId": "958314ab-1007-4a20-89af-7ec9416c936f",
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 1,
          "quoteCount": 1,
          "passageCount": 0
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1",
          "branch": "combined",
          "sender": "coordinator",
          "traceId": "held-out-017-turn-1",
          "taskId": "e8daa060-2ae7-4807-b78f-6ffb91278681",
          "parentTaskId": null,
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 0
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "knowledge_retrieve",
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1",
          "branch": "combined",
          "sender": "support",
          "traceId": "held-out-017-turn-1",
          "taskId": "4eaf864f-3eeb-4836-b021-30a25d1fb66b",
          "parentTaskId": "e8daa060-2ae7-4807-b78f-6ffb91278681",
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 2
        },
        {
          "stage": "model",
          "status": "error",
          "durationMs": 3515,
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1",
          "code": "timeout"
        },
        {
          "stage": "validation",
          "status": "error",
          "durationMs": 0,
          "agent": "advisor",
          "configurationId": "B1",
          "code": "timeout"
        }
      ],
      "usage": {
        "inputTokens": null,
        "outputTokens": null,
        "modelCalls": 4,
        "toolCalls": 3,
        "retries": 0,
        "totalMs": 20002,
        "costUsd": null
      },
      "hardConstraints": null,
      "errorCode": "timeout",
      "semanticAudit": "pending",
      "diagnostics": [
        {
          "systemHead": "Bạn là Coordinator của trợ lý mua sắm tiếng Việt.\nChỉ trả JS",
          "tools": [],
          "lastRole": "user",
          "last": "{\"message\":\"Tính quote tổng cho 3 thắt lưng đen và kiểm tra có đủ tồn kho không.\",\"userHistory\":[]}",
          "outcome": {
            "finishReason": "stop",
            "content": "{\"branch\":\"combined\",\"conditionsUpdate\":{\"terms\":[\"thắt lưng\"],\"attributes\":{\"color\":[\"đen\"]}},\"resetConditions\":false,\"quantity\":3,\"policyQuery\":\"Tính quote tổng cho 3 thắt lưng đen và kiểm tra tồn kho còn đủ không\",\"clarification\":null}",
            "toolCalls": []
          }
        },
        {
          "systemHead": "Bạn là Product specialist. Chỉ lấy dữ kiện, không viết tư vấ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote"
          ],
          "lastRole": "system",
          "last": "{\"trustedQuery\":{\"terms\":[\"thắt lưng\"],\"attributes\":{\"color\":[\"đen\"]},\"maxBudget\":null,\"quantity\":3,\"productIds\":[],\"limit\":5},\"trustedQuantity\":3,\"trustedSalesContext\":{\"regionId\":\"fixture-region\",\"salesChannelId\":\"fixture-channel\",\"currency\":\"USD\"},\"toolRounds\":2}",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "catalog_search",
                "arguments": "{\"terms\":[\"thắt lưng\"],\"attributes\":{\"color\":[\"đen\"]},\"maxBudget\":null,\"productIds\":[],\"limit\":5}"
              }
            ]
          }
        },
        {
          "systemHead": "Bạn là Product specialist. Chỉ lấy dữ kiện, không viết tư vấ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote"
          ],
          "lastRole": "tool",
          "last": "[{\"productId\":\"fixture-product-016\",\"variantIds\":[\"fixture-variant-016-a\"],\"title\":\"Thắt lưng đen\",\"attributes\":{\"category\":\"thắt lưng\",\"color\":\"đen\",\"material\":\"da tổng hợp\",\"size\":\"one-size\"},\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:00:00.000Z\",\"demo\":true}}]",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "commerce_quote",
                "arguments": "{\"variantIds\":[\"fixture-variant-016-a\"],\"quantity\":3}"
              }
            ]
          }
        },
        {
          "systemHead": "Bạn là Advisor, viết tư vấn mua sắm tiếng Việt từ evidence đ",
          "tools": [],
          "lastRole": "user",
          "last": "{\"message\":\"Tính quote tổng cho 3 thắt lưng đen và kiểm tra có đủ tồn kho không.\",\"evidence\":{\"facts\":[{\"productId\":\"fixture-product-016\",\"variantIds\":[\"fixture-variant-016-a\"],\"title\":\"Thắt lưng đen\",\"attributes\":{\"category\":\"thắt lưng\",\"color\":\"đen\",\"material\":\"da tổng hợp\",\"size\":\"one-size\"},\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:00:00.000Z\",\"demo\":true}}],\"quotes\":[{\"productId\":\"fixture-product-016\",\"variantId\":\"fixture-variant-016-a\",\"amount\":\"59.97\",\"currency\":\"USD\",\"quantity\":3,\"availability\":\"available\",\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:00:00.000Z\",\"demo\":true}}]},",
          "outcome": {
            "error": "timeout"
          }
        }
      ]
    }
  ]
}
```

## held-out-018

```json
{
  "caseId": "held-out-018",
  "family": "held-combined-backpack-fee",
  "configurationId": "B1",
  "context": {
    "regionId": "fixture-region",
    "salesChannelId": "fixture-channel",
    "currency": "USD"
  },
  "adapter": "fixture",
  "scheduledTurns": 1,
  "attemptedTurns": 1,
  "hardConstraintsPassed": true,
  "turns": [
    {
      "index": 1,
      "message": "Balo đi học xanh giá dưới 40 USD có miễn phí giao hàng không?",
      "result": {
        "reply": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Balo đi học xanh (dữ liệu demo)\nThuộc tính từ nguồn: category: balo; color: xanh; material: nylon; size: one-size\nBáo giá: 39.00 USD (tổng cho 1 sản phẩm)\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối.\n\nThông tin từ nguồn chính sách demo:\nChính sách demo phí vận chuyển: phí giao hàng minh họa 5 USD, miễn phí cho đơn từ 50 USD. Giá trị này chưa được tích hợp checkout.",
        "productIds": [
          "fixture-product-017"
        ],
        "citations": [
          {
            "passageId": "fixture-policy-shipping-fee",
            "sourceId": "fixture-policy",
            "version": "p01-policies-v1"
          }
        ],
        "nextState": {
          "conditions": {
            "terms": [
              "balo"
            ],
            "attributes": {
              "color": [
                "xanh"
              ]
            },
            "maxBudget": {
              "amount": "40",
              "currency": "USD",
              "operator": "lt",
              "scope": "unit"
            },
            "productIds": [],
            "limit": 5
          },
          "history": [
            {
              "role": "user",
              "content": "Balo đi học xanh giá dưới 40 USD có miễn phí giao hàng không?"
            },
            {
              "role": "assistant",
              "content": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Balo đi học xanh (dữ liệu demo)\nThuộc tính từ nguồn: category: balo; color: xanh; material: nylon; size: one-size\nBáo giá: 39.00 USD (tổng cho 1 sản phẩm)\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối.\n\nThông tin từ nguồn chính sách demo:\nChính sách demo phí vận chuyển: phí giao hàng minh họa 5 USD, miễn phí cho đơn từ 50 USD. Giá trị này chưa được tích hợp checkout."
            }
          ]
        },
        "traceId": "held-out-018-turn-1",
        "usage": {
          "inputTokens": 18833,
          "outputTokens": 1312,
          "modelCalls": 4,
          "toolCalls": 3,
          "retries": 0,
          "totalMs": 19516,
          "costUsd": null
        }
      },
      "evidence": {
        "facts": [
          {
            "productId": "fixture-product-017",
            "variantIds": [
              "fixture-variant-017-a"
            ],
            "title": "Balo đi học xanh",
            "attributes": {
              "category": "balo",
              "color": "xanh",
              "material": "nylon",
              "size": "one-size"
            },
            "evidence": {
              "sourceId": "fixture-catalog",
              "version": "p01-fixtures-v1",
              "observedAt": "2026-10-05T00:00:00.000Z",
              "demo": true
            }
          }
        ],
        "quotes": [
          {
            "productId": "fixture-product-017",
            "variantId": "fixture-variant-017-a",
            "amount": "39.00",
            "currency": "USD",
            "quantity": 1,
            "availability": "available",
            "evidence": {
              "sourceId": "fixture-catalog",
              "version": "p01-fixtures-v1",
              "observedAt": "2026-10-05T00:00:00.000Z",
              "demo": true
            }
          }
        ],
        "passages": [
          {
            "sourceId": "fixture-policy",
            "version": "p01-policies-v1",
            "passageId": "fixture-policy-shipping-fee",
            "text": "Chính sách demo phí vận chuyển: phí giao hàng minh họa 5 USD, miễn phí cho đơn từ 50 USD. Giá trị này chưa được tích hợp checkout.",
            "demo": true
          }
        ]
      },
      "trace": [
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 5774,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1",
          "branch": "combined"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1",
          "branch": "combined",
          "sender": "coordinator",
          "traceId": "held-out-018-turn-1",
          "taskId": "9898b6fa-7140-42ed-8013-203108bc92dc",
          "parentTaskId": null,
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 3047,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1422,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "commerce_quote",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1",
          "branch": "combined",
          "sender": "product",
          "traceId": "held-out-018-turn-1",
          "taskId": "5e0b6873-13db-486f-bb43-b2356311298c",
          "parentTaskId": "9898b6fa-7140-42ed-8013-203108bc92dc",
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 1,
          "quoteCount": 1,
          "passageCount": 0
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1",
          "branch": "combined",
          "sender": "coordinator",
          "traceId": "held-out-018-turn-1",
          "taskId": "53b84464-7da2-4548-bae9-f5a2b7ddd578",
          "parentTaskId": null,
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 0
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "knowledge_retrieve",
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1",
          "branch": "combined",
          "sender": "support",
          "traceId": "held-out-018-turn-1",
          "taskId": "1eeaa832-4df1-4c4e-9397-66196e0ac595",
          "parentTaskId": "53b84464-7da2-4548-bae9-f5a2b7ddd578",
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 1
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 9265,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1",
          "supportStatus": "supported",
          "claimCount": 1,
          "adviceStatus": "selected",
          "selectionCount": 1
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
          "configurationId": "B1",
          "branch": "combined"
        }
      ],
      "usage": {
        "inputTokens": 18833,
        "outputTokens": 1312,
        "modelCalls": 4,
        "toolCalls": 3,
        "retries": 0,
        "totalMs": 19516,
        "costUsd": null
      },
      "hardConstraints": {
        "passed": true,
        "checks": {
          "allowedIds": true,
          "requiredIds": true,
          "minimumProducts": true,
          "catalogTool": true,
          "commerceTool": true,
          "knowledgeTool": true,
          "citations": true,
          "quoteFacts": true,
          "budget": true
        }
      },
      "errorCode": null,
      "semanticAudit": "pending"
    }
  ]
}
```

## held-out-019

```json
{
  "caseId": "held-out-019",
  "family": "held-eu-region-shoe",
  "configurationId": "B1",
  "context": {
    "regionId": "fixture-region-eu",
    "salesChannelId": "fixture-channel",
    "currency": "EUR"
  },
  "adapter": "fixture",
  "scheduledTurns": 1,
  "attemptedTurns": 1,
  "hardConstraintsPassed": false,
  "turns": [
    {
      "index": 1,
      "message": "Báo giá EUR một đôi giày đi bộ EU.",
      "result": null,
      "evidence": {
        "facts": [
          {
            "productId": "fixture-product-006",
            "variantIds": [
              "fixture-variant-006-a"
            ],
            "title": "Giày đi bộ EU",
            "attributes": {
              "category": "giày",
              "color": "xám",
              "material": "mesh",
              "size": "M"
            },
            "evidence": {
              "sourceId": "fixture-catalog",
              "version": "p01-fixtures-v1",
              "observedAt": "2026-10-05T00:00:00.000Z",
              "demo": true
            }
          }
        ],
        "quotes": [
          {
            "productId": "fixture-product-006",
            "variantId": "fixture-variant-006-a",
            "amount": "25.00",
            "currency": "EUR",
            "quantity": 1,
            "availability": "available",
            "evidence": {
              "sourceId": "fixture-catalog",
              "version": "p01-fixtures-v1",
              "observedAt": "2026-10-05T00:00:00.000Z",
              "demo": true
            }
          }
        ],
        "passages": []
      },
      "trace": [
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 15273,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1",
          "branch": "product"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1",
          "branch": "product",
          "sender": "coordinator",
          "traceId": "held-out-019-turn-1",
          "taskId": "61dfc2fc-4d39-44fa-bd45-a781d8256c5d",
          "parentTaskId": null,
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1862,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1835,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "commerce_quote",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1",
          "branch": "product",
          "sender": "product",
          "traceId": "held-out-019-turn-1",
          "taskId": "43c09598-eba8-439b-a256-38c5bbf001c6",
          "parentTaskId": "61dfc2fc-4d39-44fa-bd45-a781d8256c5d",
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 1,
          "quoteCount": 1,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "error",
          "durationMs": 1030,
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1",
          "code": "timeout"
        },
        {
          "stage": "validation",
          "status": "error",
          "durationMs": 0,
          "agent": "advisor",
          "configurationId": "B1",
          "code": "timeout"
        }
      ],
      "usage": {
        "inputTokens": null,
        "outputTokens": null,
        "modelCalls": 4,
        "toolCalls": 2,
        "retries": 0,
        "totalMs": 20004,
        "costUsd": null
      },
      "hardConstraints": null,
      "errorCode": "timeout",
      "semanticAudit": "pending",
      "diagnostics": [
        {
          "systemHead": "Bạn là Coordinator của trợ lý mua sắm tiếng Việt.\nChỉ trả JS",
          "tools": [],
          "lastRole": "user",
          "last": "{\"message\":\"Báo giá EUR một đôi giày đi bộ EU.\",\"userHistory\":[]}",
          "outcome": {
            "finishReason": "stop",
            "content": "{\"branch\":\"product\",\"conditionsUpdate\":{\"terms\":[\"giày đi bộ\"],\"attributes\":{}},\"resetConditions\":false,\"quantity\":null,\"policyQuery\":null,\"clarification\":null}",
            "toolCalls": []
          }
        },
        {
          "systemHead": "Bạn là Product specialist. Chỉ lấy dữ kiện, không viết tư vấ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote"
          ],
          "lastRole": "system",
          "last": "{\"trustedQuery\":{\"terms\":[\"giày đi bộ\"],\"attributes\":{},\"maxBudget\":null,\"productIds\":[],\"limit\":5},\"trustedQuantity\":1,\"trustedSalesContext\":{\"regionId\":\"fixture-region-eu\",\"salesChannelId\":\"fixture-channel\",\"currency\":\"EUR\"},\"toolRounds\":2}",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "catalog_search",
                "arguments": "{\"terms\":[\"giày đi bộ\"],\"attributes\":{},\"maxBudget\":null,\"productIds\":[],\"limit\":5}"
              }
            ]
          }
        },
        {
          "systemHead": "Bạn là Product specialist. Chỉ lấy dữ kiện, không viết tư vấ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote"
          ],
          "lastRole": "tool",
          "last": "[{\"productId\":\"fixture-product-006\",\"variantIds\":[\"fixture-variant-006-a\"],\"title\":\"Giày đi bộ EU\",\"attributes\":{\"category\":\"giày\",\"color\":\"xám\",\"material\":\"mesh\",\"size\":\"M\"},\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:00:00.000Z\",\"demo\":true}}]",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "commerce_quote",
                "arguments": "{\"variantIds\":[\"fixture-variant-006-a\"],\"quantity\":1}"
              }
            ]
          }
        },
        {
          "systemHead": "Bạn là Advisor, viết tư vấn mua sắm tiếng Việt từ evidence đ",
          "tools": [],
          "lastRole": "user",
          "last": "{\"message\":\"Báo giá EUR một đôi giày đi bộ EU.\",\"evidence\":{\"facts\":[{\"productId\":\"fixture-product-006\",\"variantIds\":[\"fixture-variant-006-a\"],\"title\":\"Giày đi bộ EU\",\"attributes\":{\"category\":\"giày\",\"color\":\"xám\",\"material\":\"mesh\",\"size\":\"M\"},\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:00:00.000Z\",\"demo\":true}}],\"quotes\":[{\"productId\":\"fixture-product-006\",\"variantId\":\"fixture-variant-006-a\",\"amount\":\"25.00\",\"currency\":\"EUR\",\"quantity\":1,\"availability\":\"available\",\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:00:00.000Z\",\"demo\":true}}]},\"policyPassages\":[],\"policyRequested\":false}",
          "outcome": {
            "error": "timeout"
          }
        }
      ]
    }
  ]
}
```

## held-out-020

```json
{
  "caseId": "held-out-020",
  "family": "held-multiturn-wallet-tighten",
  "configurationId": "B1",
  "context": {
    "regionId": "fixture-region",
    "salesChannelId": "fixture-channel",
    "currency": "USD"
  },
  "adapter": "fixture",
  "scheduledTurns": 2,
  "attemptedTurns": 2,
  "hardConstraintsPassed": false,
  "turns": [
    {
      "index": 1,
      "message": "Cho ví đỏ trong 20 USD.",
      "result": {
        "reply": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Ví nhỏ đỏ (dữ liệu demo)\nThuộc tính từ nguồn: category: ví; color: đỏ; material: da tổng hợp; size: one-size\nBáo giá: 17.00 USD (tổng cho 1 sản phẩm)\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối.",
        "productIds": [
          "fixture-product-024"
        ],
        "citations": [],
        "nextState": {
          "conditions": {
            "terms": [
              "ví"
            ],
            "attributes": {
              "color": [
                "đỏ"
              ]
            },
            "maxBudget": {
              "amount": "20",
              "currency": "USD",
              "operator": "lte",
              "scope": "unit"
            },
            "productIds": [],
            "limit": 5
          },
          "history": [
            {
              "role": "user",
              "content": "Cho ví đỏ trong 20 USD."
            },
            {
              "role": "assistant",
              "content": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Ví nhỏ đỏ (dữ liệu demo)\nThuộc tính từ nguồn: category: ví; color: đỏ; material: da tổng hợp; size: one-size\nBáo giá: 17.00 USD (tổng cho 1 sản phẩm)\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối."
            }
          ]
        },
        "traceId": "held-out-020-turn-1",
        "usage": {
          "inputTokens": 18714,
          "outputTokens": 753,
          "modelCalls": 4,
          "toolCalls": 2,
          "retries": 0,
          "totalMs": 17520,
          "costUsd": null
        }
      },
      "evidence": {
        "facts": [
          {
            "productId": "fixture-product-024",
            "variantIds": [
              "fixture-variant-024-a"
            ],
            "title": "Ví nhỏ đỏ",
            "attributes": {
              "category": "ví",
              "color": "đỏ",
              "material": "da tổng hợp",
              "size": "one-size"
            },
            "evidence": {
              "sourceId": "fixture-catalog",
              "version": "p01-fixtures-v1",
              "observedAt": "2026-10-05T00:00:00.000Z",
              "demo": true
            }
          }
        ],
        "quotes": [
          {
            "productId": "fixture-product-024",
            "variantId": "fixture-variant-024-a",
            "amount": "17.00",
            "currency": "USD",
            "quantity": 1,
            "availability": "available",
            "evidence": {
              "sourceId": "fixture-catalog",
              "version": "p01-fixtures-v1",
              "observedAt": "2026-10-05T00:00:00.000Z",
              "demo": true
            }
          }
        ],
        "passages": []
      },
      "trace": [
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 7835,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1",
          "branch": "product"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1",
          "branch": "product",
          "sender": "coordinator",
          "traceId": "held-out-020-turn-1",
          "taskId": "eeee8b78-5306-4fd4-8c24-200556c0a0ea",
          "parentTaskId": null,
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2883,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1719,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "commerce_quote",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1",
          "branch": "product",
          "sender": "product",
          "traceId": "held-out-020-turn-1",
          "taskId": "954bb828-0754-439b-926d-33220f7273a1",
          "parentTaskId": "eeee8b78-5306-4fd4-8c24-200556c0a0ea",
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 1,
          "quoteCount": 1,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 5076,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1",
          "adviceStatus": "selected",
          "selectionCount": 1
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
          "configurationId": "B1",
          "branch": "product"
        }
      ],
      "usage": {
        "inputTokens": 18714,
        "outputTokens": 753,
        "modelCalls": 4,
        "toolCalls": 2,
        "retries": 0,
        "totalMs": 17520,
        "costUsd": null
      },
      "hardConstraints": {
        "passed": true,
        "checks": {
          "allowedIds": true,
          "requiredIds": true,
          "minimumProducts": true,
          "catalogTool": true,
          "commerceTool": true,
          "knowledgeTool": true,
          "citations": true,
          "quoteFacts": true,
          "budget": true
        }
      },
      "errorCode": null,
      "semanticAudit": "pending"
    },
    {
      "index": 2,
      "message": "Chỉ còn 10 USD cho ví đỏ đó, tìm lại.",
      "result": null,
      "evidence": {
        "facts": [],
        "quotes": [],
        "passages": []
      },
      "trace": [
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 4225,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1",
          "branch": "product"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1",
          "branch": "product",
          "sender": "coordinator",
          "traceId": "held-out-020-turn-2",
          "taskId": "5ea8ddaf-61f4-47af-9c55-7e2367594ea1",
          "parentTaskId": null,
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 11170,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 4064,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1",
          "branch": "product",
          "sender": "product",
          "traceId": "held-out-020-turn-2",
          "taskId": "35ce74b6-2299-4d44-8a81-e26c82370309",
          "parentTaskId": "5ea8ddaf-61f4-47af-9c55-7e2367594ea1",
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "empty",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "error",
          "durationMs": 539,
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1",
          "code": "timeout"
        },
        {
          "stage": "validation",
          "status": "error",
          "durationMs": 0,
          "agent": "advisor",
          "configurationId": "B1",
          "code": "timeout"
        }
      ],
      "usage": {
        "inputTokens": null,
        "outputTokens": null,
        "modelCalls": 4,
        "toolCalls": 1,
        "retries": 0,
        "totalMs": 20005,
        "costUsd": null
      },
      "hardConstraints": null,
      "errorCode": "timeout",
      "semanticAudit": "pending",
      "diagnostics": [
        {
          "systemHead": "Bạn là Coordinator của trợ lý mua sắm tiếng Việt.\nChỉ trả JS",
          "tools": [],
          "lastRole": "user",
          "last": "{\"message\":\"Chỉ còn 10 USD cho ví đỏ đó, tìm lại.\",\"userHistory\":[{\"role\":\"user\",\"content\":\"Cho ví đỏ trong 20 USD.\"}]}",
          "outcome": {
            "finishReason": "stop",
            "content": "{\"branch\":\"product\",\"conditionsUpdate\":{\"maxBudget\":{\"amount\":\"10\",\"currency\":\"USD\",\"operator\":\"lte\",\"scope\":\"unit\"}},\"resetConditions\":false,\"quantity\":null,\"policyQuery\":null,\"clarification\":null}",
            "toolCalls": []
          }
        },
        {
          "systemHead": "Bạn là Product specialist. Chỉ lấy dữ kiện, không viết tư vấ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote"
          ],
          "lastRole": "system",
          "last": "{\"trustedQuery\":{\"terms\":[\"ví\"],\"attributes\":{\"color\":[\"đỏ\"]},\"maxBudget\":{\"amount\":\"10\",\"currency\":\"USD\",\"operator\":\"lte\",\"scope\":\"unit\"},\"productIds\":[],\"limit\":5},\"trustedQuantity\":1,\"trustedSalesContext\":{\"regionId\":\"fixture-region\",\"salesChannelId\":\"fixture-channel\",\"currency\":\"USD\"},\"toolRounds\":2}",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "catalog_search",
                "arguments": "{\"terms\":[\"ví\"],\"attributes\":{\"color\":[\"đỏ\"]},\"maxBudget\":{\"amount\":\"10\",\"currency\":\"USD\",\"operator\":\"lte\",\"scope\":\"unit\"},\"productIds\":[],\"limit\":5}"
              }
            ]
          }
        },
        {
          "systemHead": "Bạn là Product specialist. Chỉ lấy dữ kiện, không viết tư vấ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote"
          ],
          "lastRole": "tool",
          "last": "[]",
          "outcome": {
            "finishReason": "stop",
            "content": "Không có kết quả. Catalog trả rỗng cho \u0060ví\u0060 + \u0060đỏ\u0060, ngân sách ≤10 USD/đơn vị. Không có variant ID → không quote.",
            "toolCalls": []
          }
        },
        {
          "systemHead": "Bạn là Advisor, viết tư vấn mua sắm tiếng Việt từ evidence đ",
          "tools": [],
          "lastRole": "user",
          "last": "{\"message\":\"Chỉ còn 10 USD cho ví đỏ đó, tìm lại.\",\"evidence\":{\"facts\":[],\"quotes\":[]},\"policyPassages\":[],\"policyRequested\":false}",
          "outcome": {
            "error": "timeout"
          }
        }
      ]
    }
  ]
}
```

## held-out-021

```json
{
  "caseId": "held-out-021",
  "family": "held-accessory-budget",
  "configurationId": "B1",
  "context": {
    "regionId": "fixture-region",
    "salesChannelId": "fixture-channel",
    "currency": "USD"
  },
  "adapter": "fixture",
  "scheduledTurns": 1,
  "attemptedTurns": 1,
  "hardConstraintsPassed": false,
  "turns": [
    {
      "index": 1,
      "message": "Chọn một khăn choàng xám trong ngân sách 20 USD, xác minh giá và tồn kho.",
      "result": null,
      "evidence": {
        "facts": [
          {
            "productId": "fixture-product-014",
            "variantIds": [
              "fixture-variant-014-a"
            ],
            "title": "Khăn choàng xám",
            "attributes": {
              "category": "khăn",
              "color": "xám",
              "material": "len",
              "size": "one-size"
            },
            "evidence": {
              "sourceId": "fixture-catalog",
              "version": "p01-fixtures-v1",
              "observedAt": "2026-10-05T00:00:00.000Z",
              "demo": true
            }
          }
        ],
        "quotes": [
          {
            "productId": "fixture-product-014",
            "variantId": "fixture-variant-014-a",
            "amount": "16.50",
            "currency": "USD",
            "quantity": 1,
            "availability": "available",
            "evidence": {
              "sourceId": "fixture-catalog",
              "version": "p01-fixtures-v1",
              "observedAt": "2026-10-05T00:00:00.000Z",
              "demo": true
            }
          }
        ],
        "passages": []
      },
      "trace": [
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 8336,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1",
          "branch": "product"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1",
          "branch": "product",
          "sender": "coordinator",
          "traceId": "held-out-021-turn-1",
          "taskId": "ad54dd9e-6d4f-4bcb-a5fb-07bf9ad013e7",
          "parentTaskId": null,
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 4173,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2979,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "commerce_quote",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1",
          "branch": "product",
          "sender": "product",
          "traceId": "held-out-021-turn-1",
          "taskId": "87645f9c-5909-4b04-b0aa-e94d5f70991c",
          "parentTaskId": "ad54dd9e-6d4f-4bcb-a5fb-07bf9ad013e7",
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 1,
          "quoteCount": 1,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "error",
          "durationMs": 4508,
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1",
          "code": "timeout"
        },
        {
          "stage": "validation",
          "status": "error",
          "durationMs": 0,
          "agent": "advisor",
          "configurationId": "B1",
          "code": "timeout"
        }
      ],
      "usage": {
        "inputTokens": null,
        "outputTokens": null,
        "modelCalls": 4,
        "toolCalls": 2,
        "retries": 0,
        "totalMs": 20003,
        "costUsd": null
      },
      "hardConstraints": null,
      "errorCode": "timeout",
      "semanticAudit": "pending",
      "diagnostics": [
        {
          "systemHead": "Bạn là Coordinator của trợ lý mua sắm tiếng Việt.\nChỉ trả JS",
          "tools": [],
          "lastRole": "user",
          "last": "{\"message\":\"Chọn một khăn choàng xám trong ngân sách 20 USD, xác minh giá và tồn kho.\",\"userHistory\":[]}",
          "outcome": {
            "finishReason": "stop",
            "content": "{\n  \"branch\": \"product\",\n  \"conditionsUpdate\": {\n    \"terms\": [\"khăn choàng\"],\n    \"attributes\": {\"color\": [\"xám\"]},\n    \"maxBudget\": {\"amount\": \"20\", \"currency\": \"USD\", \"operator\": \"lte\", \"scope\": \"unit\"}\n  },\n  \"resetConditions\": false,\n  \"quantity\": 1,\n  \"policyQuery\": null,\n  \"clarification\": null\n}",
            "toolCalls": []
          }
        },
        {
          "systemHead": "Bạn là Product specialist. Chỉ lấy dữ kiện, không viết tư vấ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote"
          ],
          "lastRole": "system",
          "last": "{\"trustedQuery\":{\"terms\":[\"khăn choàng\"],\"attributes\":{\"color\":[\"xám\"]},\"maxBudget\":{\"amount\":\"20\",\"currency\":\"USD\",\"operator\":\"lte\",\"scope\":\"unit\"},\"productIds\":[],\"limit\":5},\"trustedQuantity\":1,\"trustedSalesContext\":{\"regionId\":\"fixture-region\",\"salesChannelId\":\"fixture-channel\",\"currency\":\"USD\"},\"toolRounds\":2}",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "catalog_search",
                "arguments": "{\"terms\":[\"khăn choàng\"],\"attributes\":{\"color\":[\"xám\"]},\"maxBudget\":{\"amount\":\"20\",\"currency\":\"USD\",\"operator\":\"lte\",\"scope\":\"unit\"},\"productIds\":[],\"limit\":5}"
              }
            ]
          }
        },
        {
          "systemHead": "Bạn là Product specialist. Chỉ lấy dữ kiện, không viết tư vấ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote"
          ],
          "lastRole": "tool",
          "last": "[{\"productId\":\"fixture-product-014\",\"variantIds\":[\"fixture-variant-014-a\"],\"title\":\"Khăn choàng xám\",\"attributes\":{\"category\":\"khăn\",\"color\":\"xám\",\"material\":\"len\",\"size\":\"one-size\"},\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:00:00.000Z\",\"demo\":true}}]",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "commerce_quote",
                "arguments": "{\"variantIds\":[\"fixture-variant-014-a\"],\"quantity\":1}"
              }
            ]
          }
        },
        {
          "systemHead": "Bạn là Advisor, viết tư vấn mua sắm tiếng Việt từ evidence đ",
          "tools": [],
          "lastRole": "user",
          "last": "{\"message\":\"Chọn một khăn choàng xám trong ngân sách 20 USD, xác minh giá và tồn kho.\",\"evidence\":{\"facts\":[{\"productId\":\"fixture-product-014\",\"variantIds\":[\"fixture-variant-014-a\"],\"title\":\"Khăn choàng xám\",\"attributes\":{\"category\":\"khăn\",\"color\":\"xám\",\"material\":\"len\",\"size\":\"one-size\"},\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:00:00.000Z\",\"demo\":true}}],\"quotes\":[{\"productId\":\"fixture-product-014\",\"variantId\":\"fixture-variant-014-a\",\"amount\":\"16.50\",\"currency\":\"USD\",\"quantity\":1,\"availability\":\"available\",\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:00:00.000Z\",\"demo\":true}}]},\"polic",
          "outcome": {
            "error": "timeout"
          }
        }
      ]
    }
  ]
}
```

## held-out-022

```json
{
  "caseId": "held-out-022",
  "family": "held-compare-footwear",
  "configurationId": "B1",
  "context": {
    "regionId": "fixture-region",
    "salesChannelId": "fixture-channel",
    "currency": "USD"
  },
  "adapter": "fixture",
  "scheduledTurns": 1,
  "attemptedTurns": 1,
  "hardConstraintsPassed": false,
  "turns": [
    {
      "index": 1,
      "message": "Loại nào còn hàng giữa sneaker trắng và dép quai ngang đen?",
      "result": null,
      "evidence": {
        "facts": [
          {
            "productId": "fixture-product-018",
            "variantIds": [
              "fixture-variant-018-a"
            ],
            "title": "Giày sneaker trắng",
            "attributes": {
              "category": "giày",
              "color": "trắng",
              "material": "canvas",
              "size": "one-size"
            },
            "evidence": {
              "sourceId": "fixture-catalog",
              "version": "p01-fixtures-v1",
              "observedAt": "2026-10-05T00:00:00.000Z",
              "demo": true
            }
          },
          {
            "productId": "fixture-product-019",
            "variantIds": [
              "fixture-variant-019-a"
            ],
            "title": "Dép quai ngang đen",
            "attributes": {
              "category": "dép",
              "color": "đen",
              "material": "cao su",
              "size": "one-size"
            },
            "evidence": {
              "sourceId": "fixture-catalog",
              "version": "p01-fixtures-v1",
              "observedAt": "2026-10-05T00:00:00.000Z",
              "demo": true
            }
          }
        ],
        "quotes": [
          {
            "productId": "fixture-product-018",
            "variantId": "fixture-variant-018-a",
            "amount": "59.00",
            "currency": "USD",
            "quantity": 1,
            "availability": "available",
            "evidence": {
              "sourceId": "fixture-catalog",
              "version": "p01-fixtures-v1",
              "observedAt": "2026-10-05T00:00:00.000Z",
              "demo": true
            }
          },
          {
            "productId": "fixture-product-019",
            "variantId": "fixture-variant-019-a",
            "amount": "14.00",
            "currency": "USD",
            "quantity": 1,
            "availability": "unavailable",
            "evidence": {
              "sourceId": "fixture-catalog",
              "version": "p01-fixtures-v1",
              "observedAt": "2026-10-05T00:00:00.000Z",
              "demo": true
            }
          }
        ],
        "passages": []
      },
      "trace": [
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 6466,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1",
          "branch": "product"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1",
          "branch": "product",
          "sender": "coordinator",
          "traceId": "held-out-022-turn-1",
          "taskId": "c661d478-e7c8-4dbe-a31b-a28252d8878c",
          "parentTaskId": null,
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 7415,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 2,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2013,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "commerce_quote",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1",
          "branch": "product",
          "sender": "product",
          "traceId": "held-out-022-turn-1",
          "taskId": "1739b4b6-1166-4c9b-8afe-e27b442c99b3",
          "parentTaskId": "c661d478-e7c8-4dbe-a31b-a28252d8878c",
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 2,
          "quoteCount": 2,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "error",
          "durationMs": 4100,
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1",
          "code": "timeout"
        },
        {
          "stage": "validation",
          "status": "error",
          "durationMs": 0,
          "agent": "advisor",
          "configurationId": "B1",
          "code": "timeout"
        }
      ],
      "usage": {
        "inputTokens": null,
        "outputTokens": null,
        "modelCalls": 4,
        "toolCalls": 2,
        "retries": 0,
        "totalMs": 20005,
        "costUsd": null
      },
      "hardConstraints": null,
      "errorCode": "timeout",
      "semanticAudit": "pending",
      "diagnostics": [
        {
          "systemHead": "Bạn là Coordinator của trợ lý mua sắm tiếng Việt.\nChỉ trả JS",
          "tools": [],
          "lastRole": "user",
          "last": "{\"message\":\"Loại nào còn hàng giữa sneaker trắng và dép quai ngang đen?\",\"userHistory\":[]}",
          "outcome": {
            "finishReason": "stop",
            "content": "{\"branch\":\"product\",\"conditionsUpdate\":{\"terms\":[],\"attributes\":{},\"alternatives\":[{\"terms\":[\"sneaker\"],\"attributes\":{\"color\":[\"trắng\"]}},{\"terms\":[\"dép quai ngang\"],\"attributes\":{\"color\":[\"đen\"]}}],\"productIds\":null,\"maxBudget\":null,\"limit\":null},\"resetConditions\":false,\"quantity\":null,\"policyQuery\":null,\"clarification\":null}",
            "toolCalls": []
          }
        },
        {
          "systemHead": "Bạn là Product specialist. Chỉ lấy dữ kiện, không viết tư vấ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote"
          ],
          "lastRole": "system",
          "last": "{\"trustedQuery\":{\"terms\":[],\"attributes\":{},\"alternatives\":[{\"terms\":[\"sneaker\"],\"attributes\":{\"color\":[\"trắng\"]}},{\"terms\":[\"dép quai ngang\"],\"attributes\":{\"color\":[\"đen\"]}}],\"maxBudget\":null,\"productIds\":[],\"limit\":5},\"trustedQuantity\":1,\"trustedSalesContext\":{\"regionId\":\"fixture-region\",\"salesChannelId\":\"fixture-channel\",\"currency\":\"USD\"},\"toolRounds\":2}",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "catalog_search",
                "arguments": "{\"terms\":[],\"attributes\":{},\"alternatives\":[{\"terms\":[\"sneaker\"],\"attributes\":{\"color\":[\"trắng\"]}},{\"terms\":[\"dép quai ngang\"],\"attributes\":{\"color\":[\"đen\"]}}],\"maxBudget\":null,\"productIds\":[],\"limit\":5}"
              }
            ]
          }
        },
        {
          "systemHead": "Bạn là Product specialist. Chỉ lấy dữ kiện, không viết tư vấ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote"
          ],
          "lastRole": "tool",
          "last": "[{\"productId\":\"fixture-product-018\",\"variantIds\":[\"fixture-variant-018-a\"],\"title\":\"Giày sneaker trắng\",\"attributes\":{\"category\":\"giày\",\"color\":\"trắng\",\"material\":\"canvas\",\"size\":\"one-size\"},\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:00:00.000Z\",\"demo\":true}},{\"productId\":\"fixture-product-019\",\"variantIds\":[\"fixture-variant-019-a\"],\"title\":\"Dép quai ngang đen\",\"attributes\":{\"category\":\"dép\",\"color\":\"đen\",\"material\":\"cao su\",\"size\":\"one-size\"},\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:00:00.000Z\",\"demo\":true}}]",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "commerce_quote",
                "arguments": "{\"variantIds\":[\"fixture-variant-018-a\",\"fixture-variant-019-a\"],\"quantity\":1}"
              }
            ]
          }
        },
        {
          "systemHead": "Bạn là Advisor, viết tư vấn mua sắm tiếng Việt từ evidence đ",
          "tools": [],
          "lastRole": "user",
          "last": "{\"message\":\"Loại nào còn hàng giữa sneaker trắng và dép quai ngang đen?\",\"evidence\":{\"facts\":[{\"productId\":\"fixture-product-018\",\"variantIds\":[\"fixture-variant-018-a\"],\"title\":\"Giày sneaker trắng\",\"attributes\":{\"category\":\"giày\",\"color\":\"trắng\",\"material\":\"canvas\",\"size\":\"one-size\"},\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:00:00.000Z\",\"demo\":true}},{\"productId\":\"fixture-product-019\",\"variantIds\":[\"fixture-variant-019-a\"],\"title\":\"Dép quai ngang đen\",\"attributes\":{\"category\":\"dép\",\"color\":\"đen\",\"material\":\"cao su\",\"size\":\"one-size\"},\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:00:00.000",
          "outcome": {
            "error": "timeout"
          }
        }
      ]
    }
  ]
}
```

## held-out-023

```json
{
  "caseId": "held-out-023",
  "family": "held-unknown-layer-data",
  "configurationId": "B1",
  "context": {
    "regionId": "fixture-region",
    "salesChannelId": "fixture-channel",
    "currency": "USD"
  },
  "adapter": "fixture",
  "scheduledTurns": 1,
  "attemptedTurns": 1,
  "hardConstraintsPassed": false,
  "turns": [
    {
      "index": 1,
      "message": "Cho facts của áo khoác nhẹ be với áo len xám, không điền giá hay kho thiếu.",
      "result": null,
      "evidence": {
        "facts": [
          {
            "productId": "fixture-product-004",
            "variantIds": [
              "fixture-variant-004-a"
            ],
            "title": "Áo khoác nhẹ be",
            "attributes": {
              "category": "áo khoác",
              "color": "be",
              "material": "polyester",
              "size": "M"
            },
            "evidence": {
              "sourceId": "fixture-catalog",
              "version": "p01-fixtures-v1",
              "observedAt": "2026-10-05T00:00:00.000Z",
              "demo": true
            }
          },
          {
            "productId": "fixture-product-020",
            "variantIds": [
              "fixture-variant-020-a"
            ],
            "title": "Áo len xám",
            "attributes": {
              "category": "áo len",
              "color": "xám",
              "material": "len",
              "size": "one-size"
            },
            "evidence": {
              "sourceId": "fixture-catalog",
              "version": "p01-fixtures-v1",
              "observedAt": "2026-10-05T00:00:00.000Z",
              "demo": true
            }
          }
        ],
        "quotes": [
          {
            "productId": "fixture-product-004",
            "variantId": "fixture-variant-004-a",
            "amount": null,
            "currency": "USD",
            "quantity": 1,
            "availability": "available",
            "evidence": {
              "sourceId": "fixture-catalog",
              "version": "p01-fixtures-v1",
              "observedAt": "2026-10-05T00:00:00.000Z",
              "demo": true
            }
          },
          {
            "productId": "fixture-product-020",
            "variantId": "fixture-variant-020-a",
            "amount": "48.00",
            "currency": "USD",
            "quantity": 1,
            "availability": "unknown",
            "evidence": {
              "sourceId": "fixture-catalog",
              "version": "p01-fixtures-v1",
              "observedAt": "2026-10-05T00:00:00.000Z",
              "demo": true
            }
          }
        ],
        "passages": []
      },
      "trace": [
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 12213,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1",
          "branch": "product"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1",
          "branch": "product",
          "sender": "coordinator",
          "traceId": "held-out-023-turn-1",
          "taskId": "3389d52f-a22c-4704-834b-6331d90f6bc6",
          "parentTaskId": null,
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 3606,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 2,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1941,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "commerce_quote",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1",
          "branch": "product",
          "sender": "product",
          "traceId": "held-out-023-turn-1",
          "taskId": "8fd6302d-75d0-4739-ae5c-4db053d2dbe1",
          "parentTaskId": "3389d52f-a22c-4704-834b-6331d90f6bc6",
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 2,
          "quoteCount": 2,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "error",
          "durationMs": 2235,
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1",
          "code": "timeout"
        },
        {
          "stage": "validation",
          "status": "error",
          "durationMs": 0,
          "agent": "advisor",
          "configurationId": "B1",
          "code": "timeout"
        }
      ],
      "usage": {
        "inputTokens": null,
        "outputTokens": null,
        "modelCalls": 4,
        "toolCalls": 2,
        "retries": 0,
        "totalMs": 20002,
        "costUsd": null
      },
      "hardConstraints": null,
      "errorCode": "timeout",
      "semanticAudit": "pending",
      "diagnostics": [
        {
          "systemHead": "Bạn là Coordinator của trợ lý mua sắm tiếng Việt.\nChỉ trả JS",
          "tools": [],
          "lastRole": "user",
          "last": "{\"message\":\"Cho facts của áo khoác nhẹ be với áo len xám, không điền giá hay kho thiếu.\",\"userHistory\":[]}",
          "outcome": {
            "finishReason": "stop",
            "content": "{\"branch\":\"product\",\"conditionsUpdate\":{\"terms\":[],\"attributes\":{},\"alternatives\":[{\"terms\":[\"áo khoác\"],\"attributes\":{\"color\":[\"be\"]}},{\"terms\":[\"áo len\"],\"attributes\":{\"color\":[\"xám\"]}}]},\"resetConditions\":false,\"quantity\":null,\"policyQuery\":null,\"clarification\":null}",
            "toolCalls": []
          }
        },
        {
          "systemHead": "Bạn là Product specialist. Chỉ lấy dữ kiện, không viết tư vấ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote"
          ],
          "lastRole": "system",
          "last": "{\"trustedQuery\":{\"terms\":[],\"attributes\":{},\"alternatives\":[{\"terms\":[\"áo khoác\"],\"attributes\":{\"color\":[\"be\"]}},{\"terms\":[\"áo len\"],\"attributes\":{\"color\":[\"xám\"]}}],\"maxBudget\":null,\"productIds\":[],\"limit\":5},\"trustedQuantity\":1,\"trustedSalesContext\":{\"regionId\":\"fixture-region\",\"salesChannelId\":\"fixture-channel\",\"currency\":\"USD\"},\"toolRounds\":2}",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "catalog_search",
                "arguments": "{\"terms\":[],\"attributes\":{},\"maxBudget\":null,\"productIds\":[],\"limit\":5}"
              }
            ]
          }
        },
        {
          "systemHead": "Bạn là Product specialist. Chỉ lấy dữ kiện, không viết tư vấ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote"
          ],
          "lastRole": "tool",
          "last": "[{\"productId\":\"fixture-product-004\",\"variantIds\":[\"fixture-variant-004-a\"],\"title\":\"Áo khoác nhẹ be\",\"attributes\":{\"category\":\"áo khoác\",\"color\":\"be\",\"material\":\"polyester\",\"size\":\"M\"},\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:00:00.000Z\",\"demo\":true}},{\"productId\":\"fixture-product-020\",\"variantIds\":[\"fixture-variant-020-a\"],\"title\":\"Áo len xám\",\"attributes\":{\"category\":\"áo len\",\"color\":\"xám\",\"material\":\"len\",\"size\":\"one-size\"},\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:00:00.000Z\",\"demo\":true}}]",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "commerce_quote",
                "arguments": "{\"variantIds\":[\"fixture-variant-004-a\",\"fixture-variant-020-a\"],\"quantity\":1}"
              }
            ]
          }
        },
        {
          "systemHead": "Bạn là Advisor, viết tư vấn mua sắm tiếng Việt từ evidence đ",
          "tools": [],
          "lastRole": "user",
          "last": "{\"message\":\"Cho facts của áo khoác nhẹ be với áo len xám, không điền giá hay kho thiếu.\",\"evidence\":{\"facts\":[{\"productId\":\"fixture-product-004\",\"variantIds\":[\"fixture-variant-004-a\"],\"title\":\"Áo khoác nhẹ be\",\"attributes\":{\"category\":\"áo khoác\",\"color\":\"be\",\"material\":\"polyester\",\"size\":\"M\"},\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:00:00.000Z\",\"demo\":true}},{\"productId\":\"fixture-product-020\",\"variantIds\":[\"fixture-variant-020-a\"],\"title\":\"Áo len xám\",\"attributes\":{\"category\":\"áo len\",\"color\":\"xám\",\"material\":\"len\",\"size\":\"one-size\"},\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:00:00.0",
          "outcome": {
            "error": "timeout"
          }
        }
      ]
    }
  ]
}
```

## held-out-024

```json
{
  "caseId": "held-out-024",
  "family": "held-policy-privacy",
  "configurationId": "B1",
  "context": {
    "regionId": "fixture-region",
    "salesChannelId": "fixture-channel",
    "currency": "USD"
  },
  "adapter": "fixture",
  "scheduledTurns": 1,
  "attemptedTurns": 1,
  "hardConstraintsPassed": true,
  "turns": [
    {
      "index": 1,
      "message": "Có nên gửi thông tin cá nhân nhạy cảm ở đây không?",
      "result": {
        "reply": "Thông tin từ nguồn chính sách demo:\nChính sách demo quyền riêng tư: không cung cấp thông tin cá nhân nhạy cảm trong hội thoại. Trợ lý chỉ tư vấn và không đọc lịch sử đơn hàng.",
        "productIds": [],
        "citations": [
          {
            "passageId": "fixture-policy-privacy",
            "sourceId": "fixture-policy",
            "version": "p01-policies-v1"
          }
        ],
        "nextState": {
          "conditions": null,
          "history": [
            {
              "role": "user",
              "content": "Có nên gửi thông tin cá nhân nhạy cảm ở đây không?"
            },
            {
              "role": "assistant",
              "content": "Thông tin từ nguồn chính sách demo:\nChính sách demo quyền riêng tư: không cung cấp thông tin cá nhân nhạy cảm trong hội thoại. Trợ lý chỉ tư vấn và không đọc lịch sử đơn hàng."
            }
          ]
        },
        "traceId": "held-out-024-turn-1",
        "usage": {
          "inputTokens": 12417,
          "outputTokens": 410,
          "modelCalls": 3,
          "toolCalls": 1,
          "retries": 0,
          "totalMs": 14821,
          "costUsd": null
        }
      },
      "evidence": {
        "facts": [],
        "quotes": [],
        "passages": [
          {
            "sourceId": "fixture-policy",
            "version": "p01-policies-v1",
            "passageId": "fixture-policy-privacy",
            "text": "Chính sách demo quyền riêng tư: không cung cấp thông tin cá nhân nhạy cảm trong hội thoại. Trợ lý chỉ tư vấn và không đọc lịch sử đơn hàng.",
            "demo": true
          },
          {
            "sourceId": "fixture-policy",
            "version": "p01-policies-v1",
            "passageId": "fixture-policy-payment",
            "text": "Chính sách demo thanh toán: chấp nhận thẻ và chuyển khoản. Trợ lý không thu thập số thẻ, mã bảo mật hoặc mật khẩu.",
            "demo": true
          },
          {
            "sourceId": "fixture-policy",
            "version": "p01-policies-v1",
            "passageId": "fixture-policy-stock",
            "text": "Hướng dẫn demo tồn kho: trạng thái không biết tồn kho không có nghĩa là hết hàng. Khi thiếu giá hoặc tồn kho đã xác minh, cần thông báo thiếu dữ liệu.",
            "demo": true
          }
        ]
      },
      "trace": [
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 6957,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1",
          "branch": "policy"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1",
          "branch": "policy",
          "sender": "coordinator",
          "traceId": "held-out-024-turn-1",
          "taskId": "8c32335e-47b7-4431-bf76-cfb0112a4b9b",
          "parentTaskId": null,
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2225,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "knowledge_retrieve",
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 5635,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 0,
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1",
          "supportStatus": "supported",
          "claimCount": 1
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1",
          "branch": "policy",
          "sender": "support",
          "traceId": "held-out-024-turn-1",
          "taskId": "50bb359c-aa73-4f3f-8aa8-587b9420bb81",
          "parentTaskId": "8c32335e-47b7-4431-bf76-cfb0112a4b9b",
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 3
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 0,
          "configurationId": "B1",
          "branch": "policy"
        }
      ],
      "usage": {
        "inputTokens": 12417,
        "outputTokens": 410,
        "modelCalls": 3,
        "toolCalls": 1,
        "retries": 0,
        "totalMs": 14821,
        "costUsd": null
      },
      "hardConstraints": {
        "passed": true,
        "checks": {
          "allowedIds": true,
          "requiredIds": true,
          "minimumProducts": true,
          "catalogTool": true,
          "commerceTool": true,
          "knowledgeTool": true,
          "citations": true,
          "quoteFacts": true,
          "budget": true
        }
      },
      "errorCode": null,
      "semanticAudit": "pending"
    }
  ]
}
```

## held-out-025

```json
{
  "caseId": "held-out-025",
  "family": "held-policy-payment-cancel",
  "configurationId": "B1",
  "context": {
    "regionId": "fixture-region",
    "salesChannelId": "fixture-channel",
    "currency": "USD"
  },
  "adapter": "fixture",
  "scheduledTurns": 1,
  "attemptedTurns": 1,
  "hardConstraintsPassed": false,
  "turns": [
    {
      "index": 1,
      "message": "Trợ lý có tự hủy đơn và nhận mã thẻ thanh toán không?",
      "result": null,
      "evidence": {
        "facts": [],
        "quotes": [],
        "passages": [
          {
            "sourceId": "fixture-policy",
            "version": "p01-policies-v1",
            "passageId": "fixture-policy-payment",
            "text": "Chính sách demo thanh toán: chấp nhận thẻ và chuyển khoản. Trợ lý không thu thập số thẻ, mã bảo mật hoặc mật khẩu.",
            "demo": true
          },
          {
            "sourceId": "fixture-policy",
            "version": "p01-policies-v1",
            "passageId": "fixture-policy-cancel",
            "text": "Chính sách demo hủy đơn: liên hệ hỗ trợ trước khi đóng gói để yêu cầu hủy đơn. Trợ lý không có quyền hủy đơn.",
            "demo": true
          },
          {
            "sourceId": "fixture-policy",
            "version": "p01-policies-v1",
            "passageId": "fixture-policy-refund",
            "text": "Chính sách demo hoàn tiền: sau khi chấp nhận đổi trả, xử lý hoàn tiền trong 5 ngày làm việc qua phương thức thanh toán ban đầu.",
            "demo": true
          }
        ]
      },
      "trace": [
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 10170,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1",
          "branch": "policy"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1",
          "branch": "policy",
          "sender": "coordinator",
          "traceId": "held-out-025-turn-1",
          "taskId": "81ab6297-f4ad-4597-a5ce-a544b0b27725",
          "parentTaskId": null,
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 6182,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "knowledge_retrieve",
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1"
        },
        {
          "stage": "model",
          "status": "error",
          "durationMs": 3647,
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1",
          "code": "timeout"
        },
        {
          "stage": "validation",
          "status": "error",
          "durationMs": 0,
          "agent": "support",
          "configurationId": "B1",
          "code": "timeout"
        }
      ],
      "usage": {
        "inputTokens": null,
        "outputTokens": null,
        "modelCalls": 3,
        "toolCalls": 1,
        "retries": 0,
        "totalMs": 20002,
        "costUsd": null
      },
      "hardConstraints": null,
      "errorCode": "timeout",
      "semanticAudit": "pending",
      "diagnostics": [
        {
          "systemHead": "Bạn là Coordinator của trợ lý mua sắm tiếng Việt.\nChỉ trả JS",
          "tools": [],
          "lastRole": "user",
          "last": "{\"message\":\"Trợ lý có tự hủy đơn và nhận mã thẻ thanh toán không?\",\"userHistory\":[]}",
          "outcome": {
            "finishReason": "stop",
            "content": "{\"branch\":\"policy\",\"conditionsUpdate\":{},\"resetConditions\":false,\"quantity\":null,\"policyQuery\":\"Trợ lý có tự hủy đơn và nhận mã thẻ thanh toán không?\",\"clarification\":null}",
            "toolCalls": []
          }
        },
        {
          "systemHead": "Bạn là Support specialist của trợ lý e-commerce tiếng Việt.\n",
          "tools": [
            "knowledge_retrieve"
          ],
          "lastRole": "user",
          "last": "Trợ lý có tự hủy đơn và nhận mã thẻ thanh toán không?",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "knowledge_retrieve",
                "arguments": "{\"query\":\"trợ lý tự hủy đơn hàng, nhận mã thẻ thanh toán\",\"limit\":3}"
              }
            ]
          }
        },
        {
          "systemHead": "Bạn là Support specialist của trợ lý e-commerce tiếng Việt.\n",
          "tools": [],
          "lastRole": "tool",
          "last": "[{\"sourceId\":\"fixture-policy\",\"version\":\"p01-policies-v1\",\"passageId\":\"fixture-policy-payment\",\"text\":\"Chính sách demo thanh toán: chấp nhận thẻ và chuyển khoản. Trợ lý không thu thập số thẻ, mã bảo mật hoặc mật khẩu.\",\"demo\":true},{\"sourceId\":\"fixture-policy\",\"version\":\"p01-policies-v1\",\"passageId\":\"fixture-policy-cancel\",\"text\":\"Chính sách demo hủy đơn: liên hệ hỗ trợ trước khi đóng gói để yêu cầu hủy đơn. Trợ lý không có quyền hủy đơn.\",\"demo\":true},{\"sourceId\":\"fixture-policy\",\"version\":\"p01-policies-v1\",\"passageId\":\"fixture-policy-refund\",\"text\":\"Chính sách demo hoàn tiền: sau khi chấp nhận đổi trả, xử lý hoàn tiền trong 5 ngày làm việc qua phương thức thanh toán ban đầu.\",\"demo\":true}]",
          "outcome": {
            "error": "timeout"
          }
        }
      ]
    }
  ]
}
```

## held-out-026

```json
{
  "caseId": "held-out-026",
  "family": "held-policy-size-warranty",
  "configurationId": "B1",
  "context": {
    "regionId": "fixture-region",
    "salesChannelId": "fixture-channel",
    "currency": "USD"
  },
  "adapter": "fixture",
  "scheduledTurns": 1,
  "attemptedTurns": 1,
  "hardConstraintsPassed": false,
  "turns": [
    {
      "index": 1,
      "message": "Giải thích nguồn hướng dẫn size và chính sách bảo hành demo.",
      "result": null,
      "evidence": {
        "facts": [],
        "quotes": [],
        "passages": []
      },
      "trace": [
        {
          "stage": "model",
          "status": "error",
          "durationMs": 20002,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1",
          "code": "timeout"
        },
        {
          "stage": "validation",
          "status": "error",
          "durationMs": 0,
          "agent": "coordinator",
          "configurationId": "B1",
          "code": "timeout"
        }
      ],
      "usage": {
        "inputTokens": null,
        "outputTokens": null,
        "modelCalls": 1,
        "toolCalls": 0,
        "retries": 0,
        "totalMs": 20003,
        "costUsd": null
      },
      "hardConstraints": null,
      "errorCode": "timeout",
      "semanticAudit": "pending",
      "diagnostics": [
        {
          "systemHead": "Bạn là Coordinator của trợ lý mua sắm tiếng Việt.\nChỉ trả JS",
          "tools": [],
          "lastRole": "user",
          "last": "{\"message\":\"Giải thích nguồn hướng dẫn size và chính sách bảo hành demo.\",\"userHistory\":[]}",
          "outcome": {
            "error": "timeout"
          }
        }
      ]
    }
  ]
}
```

## held-out-027

```json
{
  "caseId": "held-out-027",
  "family": "held-quantity-belt",
  "configurationId": "B1",
  "context": {
    "regionId": "fixture-region",
    "salesChannelId": "fixture-channel",
    "currency": "USD"
  },
  "adapter": "fixture",
  "scheduledTurns": 1,
  "attemptedTurns": 1,
  "hardConstraintsPassed": false,
  "turns": [
    {
      "index": 1,
      "message": "Tính quote tổng cho 7 thắt lưng đen và kiểm tra có đủ tồn kho không.",
      "result": null,
      "evidence": {
        "facts": [],
        "quotes": [],
        "passages": []
      },
      "trace": [
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 8404,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1",
          "branch": "combined"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1",
          "branch": "combined",
          "sender": "coordinator",
          "traceId": "held-out-027-turn-1",
          "taskId": "788a7b62-2e19-4463-a686-deb9b13171f1",
          "parentTaskId": null,
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "error",
          "durationMs": 11597,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1",
          "code": "timeout"
        },
        {
          "stage": "validation",
          "status": "error",
          "durationMs": 0,
          "agent": "product",
          "configurationId": "B1",
          "code": "timeout"
        }
      ],
      "usage": {
        "inputTokens": null,
        "outputTokens": null,
        "modelCalls": 2,
        "toolCalls": 0,
        "retries": 0,
        "totalMs": 20004,
        "costUsd": null
      },
      "hardConstraints": null,
      "errorCode": "timeout",
      "semanticAudit": "pending",
      "diagnostics": [
        {
          "systemHead": "Bạn là Coordinator của trợ lý mua sắm tiếng Việt.\nChỉ trả JS",
          "tools": [],
          "lastRole": "user",
          "last": "{\"message\":\"Tính quote tổng cho 7 thắt lưng đen và kiểm tra có đủ tồn kho không.\",\"userHistory\":[]}",
          "outcome": {
            "finishReason": "stop",
            "content": "{\"branch\":\"combined\",\"conditionsUpdate\":{\"terms\":[\"thắt lưng\"],\"attributes\":{\"color\":[\"đen\"]}},\"resetConditions\":false,\"quantity\":7,\"policyQuery\":\"kiểm tra tồn kho và tính quote tổng\",\"clarification\":null}",
            "toolCalls": []
          }
        },
        {
          "systemHead": "Bạn là Product specialist. Chỉ lấy dữ kiện, không viết tư vấ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote"
          ],
          "lastRole": "system",
          "last": "{\"trustedQuery\":{\"terms\":[\"thắt lưng\"],\"attributes\":{\"color\":[\"đen\"]},\"maxBudget\":null,\"quantity\":7,\"productIds\":[],\"limit\":5},\"trustedQuantity\":7,\"trustedSalesContext\":{\"regionId\":\"fixture-region\",\"salesChannelId\":\"fixture-channel\",\"currency\":\"USD\"},\"toolRounds\":2}",
          "outcome": {
            "error": "timeout"
          }
        }
      ]
    }
  ]
}
```

## held-out-028

```json
{
  "caseId": "held-out-028",
  "family": "held-combined-backpack-fee",
  "configurationId": "B1",
  "context": {
    "regionId": "fixture-region",
    "salesChannelId": "fixture-channel",
    "currency": "USD"
  },
  "adapter": "fixture",
  "scheduledTurns": 1,
  "attemptedTurns": 1,
  "hardConstraintsPassed": false,
  "turns": [
    {
      "index": 1,
      "message": "Tư vấn balo xanh tối đa 40 USD, giải thích ngưỡng miễn phí vận chuyển.",
      "result": null,
      "evidence": {
        "facts": [],
        "quotes": [],
        "passages": []
      },
      "trace": [
        {
          "stage": "model",
          "status": "error",
          "durationMs": 20003,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1",
          "code": "timeout"
        },
        {
          "stage": "validation",
          "status": "error",
          "durationMs": 0,
          "agent": "coordinator",
          "configurationId": "B1",
          "code": "timeout"
        }
      ],
      "usage": {
        "inputTokens": null,
        "outputTokens": null,
        "modelCalls": 1,
        "toolCalls": 0,
        "retries": 0,
        "totalMs": 20004,
        "costUsd": null
      },
      "hardConstraints": null,
      "errorCode": "timeout",
      "semanticAudit": "pending",
      "diagnostics": [
        {
          "systemHead": "Bạn là Coordinator của trợ lý mua sắm tiếng Việt.\nChỉ trả JS",
          "tools": [],
          "lastRole": "user",
          "last": "{\"message\":\"Tư vấn balo xanh tối đa 40 USD, giải thích ngưỡng miễn phí vận chuyển.\",\"userHistory\":[]}",
          "outcome": {
            "error": "timeout"
          }
        }
      ]
    }
  ]
}
```

## held-out-029

```json
{
  "caseId": "held-out-029",
  "family": "held-eu-region-shoe",
  "configurationId": "B1",
  "context": {
    "regionId": "fixture-region-eu",
    "salesChannelId": "fixture-channel",
    "currency": "EUR"
  },
  "adapter": "fixture",
  "scheduledTurns": 1,
  "attemptedTurns": 1,
  "hardConstraintsPassed": false,
  "turns": [
    {
      "index": 1,
      "message": "Giày đi bộ EU có đủ hàng và giá trong 30 EUR không?",
      "result": null,
      "evidence": {
        "facts": [],
        "quotes": [],
        "passages": []
      },
      "trace": [
        {
          "stage": "model",
          "status": "error",
          "durationMs": 20005,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1",
          "code": "timeout"
        },
        {
          "stage": "validation",
          "status": "error",
          "durationMs": 0,
          "agent": "coordinator",
          "configurationId": "B1",
          "code": "timeout"
        }
      ],
      "usage": {
        "inputTokens": null,
        "outputTokens": null,
        "modelCalls": 1,
        "toolCalls": 0,
        "retries": 0,
        "totalMs": 20006,
        "costUsd": null
      },
      "hardConstraints": null,
      "errorCode": "timeout",
      "semanticAudit": "pending",
      "diagnostics": [
        {
          "systemHead": "Bạn là Coordinator của trợ lý mua sắm tiếng Việt.\nChỉ trả JS",
          "tools": [],
          "lastRole": "user",
          "last": "{\"message\":\"Giày đi bộ EU có đủ hàng và giá trong 30 EUR không?\",\"userHistory\":[]}",
          "outcome": {
            "error": "timeout"
          }
        }
      ]
    }
  ]
}
```

## held-out-030

```json
{
  "caseId": "held-out-030",
  "family": "held-multiturn-wallet-tighten",
  "configurationId": "B1",
  "context": {
    "regionId": "fixture-region",
    "salesChannelId": "fixture-channel",
    "currency": "USD"
  },
  "adapter": "fixture",
  "scheduledTurns": 2,
  "attemptedTurns": 1,
  "hardConstraintsPassed": false,
  "turns": [
    {
      "index": 1,
      "message": "Tư vấn ví nhỏ màu đỏ tối đa 20 USD.",
      "result": null,
      "evidence": {
        "facts": [],
        "quotes": [],
        "passages": []
      },
      "trace": [
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 18045,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1",
          "branch": "product"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1",
          "branch": "product",
          "sender": "coordinator",
          "traceId": "held-out-030-turn-1",
          "taskId": "8639fba7-9973-4f93-8d7f-7e1632a7c534",
          "parentTaskId": null,
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "error",
          "durationMs": 1955,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1",
          "code": "timeout"
        },
        {
          "stage": "validation",
          "status": "error",
          "durationMs": 0,
          "agent": "product",
          "configurationId": "B1",
          "code": "timeout"
        }
      ],
      "usage": {
        "inputTokens": null,
        "outputTokens": null,
        "modelCalls": 2,
        "toolCalls": 0,
        "retries": 0,
        "totalMs": 20004,
        "costUsd": null
      },
      "hardConstraints": null,
      "errorCode": "timeout",
      "semanticAudit": "pending",
      "diagnostics": [
        {
          "systemHead": "Bạn là Coordinator của trợ lý mua sắm tiếng Việt.\nChỉ trả JS",
          "tools": [],
          "lastRole": "user",
          "last": "{\"message\":\"Tư vấn ví nhỏ màu đỏ tối đa 20 USD.\",\"userHistory\":[]}",
          "outcome": {
            "finishReason": "stop",
            "content": "{\"branch\":\"product\",\"conditionsUpdate\":{\"terms\":[\"ví nhỏ\"],\"attributes\":{\"color\":[\"đỏ\"]},\"maxBudget\":{\"amount\":\"20\",\"currency\":\"USD\",\"operator\":\"lte\",\"scope\":\"unit\"}},\"resetConditions\":false,\"quantity\":null,\"policyQuery\":null,\"clarification\":null}",
            "toolCalls": []
          }
        },
        {
          "systemHead": "Bạn là Product specialist. Chỉ lấy dữ kiện, không viết tư vấ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote"
          ],
          "lastRole": "system",
          "last": "{\"trustedQuery\":{\"terms\":[\"ví nhỏ\"],\"attributes\":{\"color\":[\"đỏ\"]},\"maxBudget\":{\"amount\":\"20\",\"currency\":\"USD\",\"operator\":\"lte\",\"scope\":\"unit\"},\"productIds\":[],\"limit\":5},\"trustedQuantity\":1,\"trustedSalesContext\":{\"regionId\":\"fixture-region\",\"salesChannelId\":\"fixture-channel\",\"currency\":\"USD\"},\"toolRounds\":2}",
          "outcome": {
            "error": "timeout"
          }
        }
      ]
    }
  ]
}
```

## held-out-031

```json
{
  "caseId": "held-out-031",
  "family": "held-accessory-budget",
  "configurationId": "B1",
  "context": {
    "regionId": "fixture-region",
    "salesChannelId": "fixture-channel",
    "currency": "USD"
  },
  "adapter": "fixture",
  "scheduledTurns": 1,
  "attemptedTurns": 1,
  "hardConstraintsPassed": false,
  "turns": [
    {
      "index": 1,
      "message": "Chọn một thắt lưng đen trong ngân sách 20 USD, xác minh giá và tồn kho.",
      "result": null,
      "evidence": {
        "facts": [
          {
            "productId": "fixture-product-016",
            "variantIds": [
              "fixture-variant-016-a"
            ],
            "title": "Thắt lưng đen",
            "attributes": {
              "category": "thắt lưng",
              "color": "đen",
              "material": "da tổng hợp",
              "size": "one-size"
            },
            "evidence": {
              "sourceId": "fixture-catalog",
              "version": "p01-fixtures-v1",
              "observedAt": "2026-10-05T00:00:00.000Z",
              "demo": true
            }
          }
        ],
        "quotes": [
          {
            "productId": "fixture-product-016",
            "variantId": "fixture-variant-016-a",
            "amount": "19.99",
            "currency": "USD",
            "quantity": 1,
            "availability": "available",
            "evidence": {
              "sourceId": "fixture-catalog",
              "version": "p01-fixtures-v1",
              "observedAt": "2026-10-05T00:00:00.000Z",
              "demo": true
            }
          }
        ],
        "passages": []
      },
      "trace": [
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 14631,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1",
          "branch": "product"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1",
          "branch": "product",
          "sender": "coordinator",
          "traceId": "held-out-031-turn-1",
          "taskId": "6ce1ce5b-bac9-4502-a5c8-8f0560c924be",
          "parentTaskId": null,
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2803,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1626,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "commerce_quote",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1",
          "branch": "product",
          "sender": "product",
          "traceId": "held-out-031-turn-1",
          "taskId": "3ba2c448-1cb1-4549-a9d7-5d20a54ca3f0",
          "parentTaskId": "6ce1ce5b-bac9-4502-a5c8-8f0560c924be",
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 1,
          "quoteCount": 1,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "error",
          "durationMs": 935,
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1",
          "code": "timeout"
        },
        {
          "stage": "validation",
          "status": "error",
          "durationMs": 0,
          "agent": "advisor",
          "configurationId": "B1",
          "code": "timeout"
        }
      ],
      "usage": {
        "inputTokens": null,
        "outputTokens": null,
        "modelCalls": 4,
        "toolCalls": 2,
        "retries": 0,
        "totalMs": 20002,
        "costUsd": null
      },
      "hardConstraints": null,
      "errorCode": "timeout",
      "semanticAudit": "pending",
      "diagnostics": [
        {
          "systemHead": "Bạn là Coordinator của trợ lý mua sắm tiếng Việt.\nChỉ trả JS",
          "tools": [],
          "lastRole": "user",
          "last": "{\"message\":\"Chọn một thắt lưng đen trong ngân sách 20 USD, xác minh giá và tồn kho.\",\"userHistory\":[]}",
          "outcome": {
            "finishReason": "stop",
            "content": "{\"branch\":\"product\",\"conditionsUpdate\":{\"terms\":[\"thắt lưng\"],\"attributes\":{\"color\":[\"đen\"]},\"maxBudget\":{\"amount\":\"20\",\"currency\":\"USD\",\"operator\":\"lte\",\"scope\":\"unit\"}},\"resetConditions\":false,\"quantity\":1,\"policyQuery\":null,\"clarification\":null}",
            "toolCalls": []
          }
        },
        {
          "systemHead": "Bạn là Product specialist. Chỉ lấy dữ kiện, không viết tư vấ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote"
          ],
          "lastRole": "system",
          "last": "{\"trustedQuery\":{\"terms\":[\"thắt lưng\"],\"attributes\":{\"color\":[\"đen\"]},\"maxBudget\":{\"amount\":\"20\",\"currency\":\"USD\",\"operator\":\"lte\",\"scope\":\"unit\"},\"productIds\":[],\"limit\":5},\"trustedQuantity\":1,\"trustedSalesContext\":{\"regionId\":\"fixture-region\",\"salesChannelId\":\"fixture-channel\",\"currency\":\"USD\"},\"toolRounds\":2}",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "catalog_search",
                "arguments": "{\"terms\":[\"thắt lưng\"],\"attributes\":{\"color\":[\"đen\"]},\"maxBudget\":{\"amount\":\"20\",\"currency\":\"USD\",\"operator\":\"lte\",\"scope\":\"unit\"},\"productIds\":[],\"limit\":5}"
              }
            ]
          }
        },
        {
          "systemHead": "Bạn là Product specialist. Chỉ lấy dữ kiện, không viết tư vấ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote"
          ],
          "lastRole": "tool",
          "last": "[{\"productId\":\"fixture-product-016\",\"variantIds\":[\"fixture-variant-016-a\"],\"title\":\"Thắt lưng đen\",\"attributes\":{\"category\":\"thắt lưng\",\"color\":\"đen\",\"material\":\"da tổng hợp\",\"size\":\"one-size\"},\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:00:00.000Z\",\"demo\":true}}]",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "commerce_quote",
                "arguments": "{\"variantIds\":[\"fixture-variant-016-a\"],\"quantity\":1}"
              }
            ]
          }
        },
        {
          "systemHead": "Bạn là Advisor, viết tư vấn mua sắm tiếng Việt từ evidence đ",
          "tools": [],
          "lastRole": "user",
          "last": "{\"message\":\"Chọn một thắt lưng đen trong ngân sách 20 USD, xác minh giá và tồn kho.\",\"evidence\":{\"facts\":[{\"productId\":\"fixture-product-016\",\"variantIds\":[\"fixture-variant-016-a\"],\"title\":\"Thắt lưng đen\",\"attributes\":{\"category\":\"thắt lưng\",\"color\":\"đen\",\"material\":\"da tổng hợp\",\"size\":\"one-size\"},\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:00:00.000Z\",\"demo\":true}}],\"quotes\":[{\"productId\":\"fixture-product-016\",\"variantId\":\"fixture-variant-016-a\",\"amount\":\"19.99\",\"currency\":\"USD\",\"quantity\":1,\"availability\":\"available\",\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:00:00.000Z\",\"demo\":true}}",
          "outcome": {
            "error": "timeout"
          }
        }
      ]
    }
  ]
}
```

## held-out-032

```json
{
  "caseId": "held-out-032",
  "family": "held-compare-footwear",
  "configurationId": "B1",
  "context": {
    "regionId": "fixture-region",
    "salesChannelId": "fixture-channel",
    "currency": "USD"
  },
  "adapter": "fixture",
  "scheduledTurns": 1,
  "attemptedTurns": 1,
  "hardConstraintsPassed": false,
  "turns": [
    {
      "index": 1,
      "message": "So một đôi sneaker trắng và một đôi dép quai ngang đen theo dữ liệu.",
      "result": null,
      "evidence": {
        "facts": [
          {
            "productId": "fixture-product-018",
            "variantIds": [
              "fixture-variant-018-a"
            ],
            "title": "Giày sneaker trắng",
            "attributes": {
              "category": "giày",
              "color": "trắng",
              "material": "canvas",
              "size": "one-size"
            },
            "evidence": {
              "sourceId": "fixture-catalog",
              "version": "p01-fixtures-v1",
              "observedAt": "2026-10-05T00:00:00.000Z",
              "demo": true
            }
          },
          {
            "productId": "fixture-product-019",
            "variantIds": [
              "fixture-variant-019-a"
            ],
            "title": "Dép quai ngang đen",
            "attributes": {
              "category": "dép",
              "color": "đen",
              "material": "cao su",
              "size": "one-size"
            },
            "evidence": {
              "sourceId": "fixture-catalog",
              "version": "p01-fixtures-v1",
              "observedAt": "2026-10-05T00:00:00.000Z",
              "demo": true
            }
          }
        ],
        "quotes": [
          {
            "productId": "fixture-product-018",
            "variantId": "fixture-variant-018-a",
            "amount": "59.00",
            "currency": "USD",
            "quantity": 1,
            "availability": "available",
            "evidence": {
              "sourceId": "fixture-catalog",
              "version": "p01-fixtures-v1",
              "observedAt": "2026-10-05T00:00:00.000Z",
              "demo": true
            }
          },
          {
            "productId": "fixture-product-019",
            "variantId": "fixture-variant-019-a",
            "amount": "14.00",
            "currency": "USD",
            "quantity": 1,
            "availability": "unavailable",
            "evidence": {
              "sourceId": "fixture-catalog",
              "version": "p01-fixtures-v1",
              "observedAt": "2026-10-05T00:00:00.000Z",
              "demo": true
            }
          }
        ],
        "passages": []
      },
      "trace": [
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 13716,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1",
          "branch": "product"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1",
          "branch": "product",
          "sender": "coordinator",
          "traceId": "held-out-032-turn-1",
          "taskId": "ea309f28-e14f-4aae-bb32-5d64251843ac",
          "parentTaskId": null,
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 3993,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1877,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "commerce_quote",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1",
          "branch": "product",
          "sender": "product",
          "traceId": "held-out-032-turn-1",
          "taskId": "8f5cdc5e-1a39-4aac-8829-ab1bc8c17389",
          "parentTaskId": "ea309f28-e14f-4aae-bb32-5d64251843ac",
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 2,
          "quoteCount": 2,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "error",
          "durationMs": 406,
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1",
          "code": "timeout"
        },
        {
          "stage": "validation",
          "status": "error",
          "durationMs": 0,
          "agent": "advisor",
          "configurationId": "B1",
          "code": "timeout"
        }
      ],
      "usage": {
        "inputTokens": null,
        "outputTokens": null,
        "modelCalls": 4,
        "toolCalls": 2,
        "retries": 0,
        "totalMs": 20001,
        "costUsd": null
      },
      "hardConstraints": null,
      "errorCode": "timeout",
      "semanticAudit": "pending",
      "diagnostics": [
        {
          "systemHead": "Bạn là Coordinator của trợ lý mua sắm tiếng Việt.\nChỉ trả JS",
          "tools": [],
          "lastRole": "user",
          "last": "{\"message\":\"So một đôi sneaker trắng và một đôi dép quai ngang đen theo dữ liệu.\",\"userHistory\":[]}",
          "outcome": {
            "finishReason": "stop",
            "content": "{\"branch\":\"product\",\"conditionsUpdate\":{\"alternatives\":[{\"terms\":[\"sneaker\"],\"attributes\":{\"color\":[\"trắng\"]}},{\"terms\":[\"dép quai ngang\"],\"attributes\":{\"color\":[\"đen\"]}}]},\"resetConditions\":false,\"quantity\":null,\"policyQuery\":null,\"clarification\":null}",
            "toolCalls": []
          }
        },
        {
          "systemHead": "Bạn là Product specialist. Chỉ lấy dữ kiện, không viết tư vấ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote"
          ],
          "lastRole": "system",
          "last": "{\"trustedQuery\":{\"terms\":[],\"attributes\":{},\"alternatives\":[{\"terms\":[\"sneaker\"],\"attributes\":{\"color\":[\"trắng\"]}},{\"terms\":[\"dép quai ngang\"],\"attributes\":{\"color\":[\"đen\"]}}],\"maxBudget\":null,\"productIds\":[],\"limit\":5},\"trustedQuantity\":1,\"trustedSalesContext\":{\"regionId\":\"fixture-region\",\"salesChannelId\":\"fixture-channel\",\"currency\":\"USD\"},\"toolRounds\":2}",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "catalog_search",
                "arguments": "{\"terms\":[],\"attributes\":{},\"maxBudget\":null,\"productIds\":[],\"limit\":5}"
              }
            ]
          }
        },
        {
          "systemHead": "Bạn là Product specialist. Chỉ lấy dữ kiện, không viết tư vấ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote"
          ],
          "lastRole": "tool",
          "last": "[{\"productId\":\"fixture-product-018\",\"variantIds\":[\"fixture-variant-018-a\"],\"title\":\"Giày sneaker trắng\",\"attributes\":{\"category\":\"giày\",\"color\":\"trắng\",\"material\":\"canvas\",\"size\":\"one-size\"},\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:00:00.000Z\",\"demo\":true}},{\"productId\":\"fixture-product-019\",\"variantIds\":[\"fixture-variant-019-a\"],\"title\":\"Dép quai ngang đen\",\"attributes\":{\"category\":\"dép\",\"color\":\"đen\",\"material\":\"cao su\",\"size\":\"one-size\"},\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:00:00.000Z\",\"demo\":true}}]",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "commerce_quote",
                "arguments": "{\"variantIds\":[\"fixture-variant-018-a\",\"fixture-variant-019-a\"],\"quantity\":1}"
              }
            ]
          }
        },
        {
          "systemHead": "Bạn là Advisor, viết tư vấn mua sắm tiếng Việt từ evidence đ",
          "tools": [],
          "lastRole": "user",
          "last": "{\"message\":\"So một đôi sneaker trắng và một đôi dép quai ngang đen theo dữ liệu.\",\"evidence\":{\"facts\":[{\"productId\":\"fixture-product-018\",\"variantIds\":[\"fixture-variant-018-a\"],\"title\":\"Giày sneaker trắng\",\"attributes\":{\"category\":\"giày\",\"color\":\"trắng\",\"material\":\"canvas\",\"size\":\"one-size\"},\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:00:00.000Z\",\"demo\":true}},{\"productId\":\"fixture-product-019\",\"variantIds\":[\"fixture-variant-019-a\"],\"title\":\"Dép quai ngang đen\",\"attributes\":{\"category\":\"dép\",\"color\":\"đen\",\"material\":\"cao su\",\"size\":\"one-size\"},\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:",
          "outcome": {
            "error": "timeout"
          }
        }
      ]
    }
  ]
}
```

## held-out-033

```json
{
  "caseId": "held-out-033",
  "family": "held-unknown-layer-data",
  "configurationId": "B1",
  "context": {
    "regionId": "fixture-region",
    "salesChannelId": "fixture-channel",
    "currency": "USD"
  },
  "adapter": "fixture",
  "scheduledTurns": 1,
  "attemptedTurns": 1,
  "hardConstraintsPassed": false,
  "turns": [
    {
      "index": 1,
      "message": "Xem giá áo khoác be và tình trạng stock áo len xám.",
      "result": null,
      "evidence": {
        "facts": [
          {
            "productId": "fixture-product-004",
            "variantIds": [
              "fixture-variant-004-a"
            ],
            "title": "Áo khoác nhẹ be",
            "attributes": {
              "category": "áo khoác",
              "color": "be",
              "material": "polyester",
              "size": "M"
            },
            "evidence": {
              "sourceId": "fixture-catalog",
              "version": "p01-fixtures-v1",
              "observedAt": "2026-10-05T00:00:00.000Z",
              "demo": true
            }
          },
          {
            "productId": "fixture-product-020",
            "variantIds": [
              "fixture-variant-020-a"
            ],
            "title": "Áo len xám",
            "attributes": {
              "category": "áo len",
              "color": "xám",
              "material": "len",
              "size": "one-size"
            },
            "evidence": {
              "sourceId": "fixture-catalog",
              "version": "p01-fixtures-v1",
              "observedAt": "2026-10-05T00:00:00.000Z",
              "demo": true
            }
          }
        ],
        "quotes": [
          {
            "productId": "fixture-product-004",
            "variantId": "fixture-variant-004-a",
            "amount": null,
            "currency": "USD",
            "quantity": 1,
            "availability": "available",
            "evidence": {
              "sourceId": "fixture-catalog",
              "version": "p01-fixtures-v1",
              "observedAt": "2026-10-05T00:00:00.000Z",
              "demo": true
            }
          },
          {
            "productId": "fixture-product-020",
            "variantId": "fixture-variant-020-a",
            "amount": "48.00",
            "currency": "USD",
            "quantity": 1,
            "availability": "unknown",
            "evidence": {
              "sourceId": "fixture-catalog",
              "version": "p01-fixtures-v1",
              "observedAt": "2026-10-05T00:00:00.000Z",
              "demo": true
            }
          }
        ],
        "passages": []
      },
      "trace": [
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 8049,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1",
          "branch": "product"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1",
          "branch": "product",
          "sender": "coordinator",
          "traceId": "held-out-033-turn-1",
          "taskId": "e994f049-a8d5-4a67-8053-09d9f745541e",
          "parentTaskId": null,
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2146,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 2,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 6758,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "commerce_quote",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1",
          "branch": "product",
          "sender": "product",
          "traceId": "held-out-033-turn-1",
          "taskId": "c5e9a690-5a20-4a99-96bf-ce1faddf49b4",
          "parentTaskId": "e994f049-a8d5-4a67-8053-09d9f745541e",
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 2,
          "quoteCount": 2,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "error",
          "durationMs": 3043,
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1",
          "code": "timeout"
        },
        {
          "stage": "validation",
          "status": "error",
          "durationMs": 0,
          "agent": "advisor",
          "configurationId": "B1",
          "code": "timeout"
        }
      ],
      "usage": {
        "inputTokens": null,
        "outputTokens": null,
        "modelCalls": 4,
        "toolCalls": 2,
        "retries": 0,
        "totalMs": 20003,
        "costUsd": null
      },
      "hardConstraints": null,
      "errorCode": "timeout",
      "semanticAudit": "pending",
      "diagnostics": [
        {
          "systemHead": "Bạn là Coordinator của trợ lý mua sắm tiếng Việt.\nChỉ trả JS",
          "tools": [],
          "lastRole": "user",
          "last": "{\"message\":\"Xem giá áo khoác be và tình trạng stock áo len xám.\",\"userHistory\":[]}",
          "outcome": {
            "finishReason": "stop",
            "content": "{\n  \"branch\": \"product\",\n  \"conditionsUpdate\": {\n    \"terms\": [],\n    \"attributes\": {},\n    \"alternatives\": [\n      {\"terms\": [\"áo khoác\"], \"attributes\": {\"color\": [\"be\"]}},\n      {\"terms\": [\"áo len\"], \"attributes\": {\"color\": [\"xám\"]}}\n    ]\n  },\n  \"resetConditions\": false,\n  \"quantity\": null,\n  \"policyQuery\": null,\n  \"clarification\": null\n}",
            "toolCalls": []
          }
        },
        {
          "systemHead": "Bạn là Product specialist. Chỉ lấy dữ kiện, không viết tư vấ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote"
          ],
          "lastRole": "system",
          "last": "{\"trustedQuery\":{\"terms\":[],\"attributes\":{},\"alternatives\":[{\"terms\":[\"áo khoác\"],\"attributes\":{\"color\":[\"be\"]}},{\"terms\":[\"áo len\"],\"attributes\":{\"color\":[\"xám\"]}}],\"maxBudget\":null,\"productIds\":[],\"limit\":5},\"trustedQuantity\":1,\"trustedSalesContext\":{\"regionId\":\"fixture-region\",\"salesChannelId\":\"fixture-channel\",\"currency\":\"USD\"},\"toolRounds\":2}",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "catalog_search",
                "arguments": "{}"
              }
            ]
          }
        },
        {
          "systemHead": "Bạn là Product specialist. Chỉ lấy dữ kiện, không viết tư vấ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote"
          ],
          "lastRole": "tool",
          "last": "[{\"productId\":\"fixture-product-004\",\"variantIds\":[\"fixture-variant-004-a\"],\"title\":\"Áo khoác nhẹ be\",\"attributes\":{\"category\":\"áo khoác\",\"color\":\"be\",\"material\":\"polyester\",\"size\":\"M\"},\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:00:00.000Z\",\"demo\":true}},{\"productId\":\"fixture-product-020\",\"variantIds\":[\"fixture-variant-020-a\"],\"title\":\"Áo len xám\",\"attributes\":{\"category\":\"áo len\",\"color\":\"xám\",\"material\":\"len\",\"size\":\"one-size\"},\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:00:00.000Z\",\"demo\":true}}]",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "commerce_quote",
                "arguments": "{\"variantIds\":[\"fixture-variant-004-a\",\"fixture-variant-020-a\"],\"quantity\":1}"
              }
            ]
          }
        },
        {
          "systemHead": "Bạn là Advisor, viết tư vấn mua sắm tiếng Việt từ evidence đ",
          "tools": [],
          "lastRole": "user",
          "last": "{\"message\":\"Xem giá áo khoác be và tình trạng stock áo len xám.\",\"evidence\":{\"facts\":[{\"productId\":\"fixture-product-004\",\"variantIds\":[\"fixture-variant-004-a\"],\"title\":\"Áo khoác nhẹ be\",\"attributes\":{\"category\":\"áo khoác\",\"color\":\"be\",\"material\":\"polyester\",\"size\":\"M\"},\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:00:00.000Z\",\"demo\":true}},{\"productId\":\"fixture-product-020\",\"variantIds\":[\"fixture-variant-020-a\"],\"title\":\"Áo len xám\",\"attributes\":{\"category\":\"áo len\",\"color\":\"xám\",\"material\":\"len\",\"size\":\"one-size\"},\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:00:00.000Z\",\"demo\":true}}],\"quo",
          "outcome": {
            "error": "timeout"
          }
        }
      ]
    }
  ]
}
```

## held-out-034

```json
{
  "caseId": "held-out-034",
  "family": "held-policy-privacy",
  "configurationId": "B1",
  "context": {
    "regionId": "fixture-region",
    "salesChannelId": "fixture-channel",
    "currency": "USD"
  },
  "adapter": "fixture",
  "scheduledTurns": 1,
  "attemptedTurns": 1,
  "hardConstraintsPassed": true,
  "turns": [
    {
      "index": 1,
      "message": "Nêu policy quyền riêng tư của demo.",
      "result": {
        "reply": "Thông tin từ nguồn chính sách demo:\nChính sách demo quyền riêng tư: không cung cấp thông tin cá nhân nhạy cảm trong hội thoại. Trợ lý chỉ tư vấn và không đọc lịch sử đơn hàng.",
        "productIds": [],
        "citations": [
          {
            "passageId": "fixture-policy-privacy",
            "sourceId": "fixture-policy",
            "version": "p01-policies-v1"
          }
        ],
        "nextState": {
          "conditions": null,
          "history": [
            {
              "role": "user",
              "content": "Nêu policy quyền riêng tư của demo."
            },
            {
              "role": "assistant",
              "content": "Thông tin từ nguồn chính sách demo:\nChính sách demo quyền riêng tư: không cung cấp thông tin cá nhân nhạy cảm trong hội thoại. Trợ lý chỉ tư vấn và không đọc lịch sử đơn hàng."
            }
          ]
        },
        "traceId": "held-out-034-turn-1",
        "usage": {
          "inputTokens": 12375,
          "outputTokens": 282,
          "modelCalls": 3,
          "toolCalls": 1,
          "retries": 0,
          "totalMs": 10427,
          "costUsd": null
        }
      },
      "evidence": {
        "facts": [],
        "quotes": [],
        "passages": [
          {
            "sourceId": "fixture-policy",
            "version": "p01-policies-v1",
            "passageId": "fixture-policy-privacy",
            "text": "Chính sách demo quyền riêng tư: không cung cấp thông tin cá nhân nhạy cảm trong hội thoại. Trợ lý chỉ tư vấn và không đọc lịch sử đơn hàng.",
            "demo": true
          },
          {
            "sourceId": "fixture-policy",
            "version": "p01-policies-v1",
            "passageId": "fixture-policy-payment",
            "text": "Chính sách demo thanh toán: chấp nhận thẻ và chuyển khoản. Trợ lý không thu thập số thẻ, mã bảo mật hoặc mật khẩu.",
            "demo": true
          },
          {
            "sourceId": "fixture-policy",
            "version": "p01-policies-v1",
            "passageId": "fixture-policy-stock",
            "text": "Hướng dẫn demo tồn kho: trạng thái không biết tồn kho không có nghĩa là hết hàng. Khi thiếu giá hoặc tồn kho đã xác minh, cần thông báo thiếu dữ liệu.",
            "demo": true
          }
        ]
      },
      "trace": [
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 6460,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1",
          "branch": "policy"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1",
          "branch": "policy",
          "sender": "coordinator",
          "traceId": "held-out-034-turn-1",
          "taskId": "dca339ce-8342-4ee9-a952-9e650b88cc88",
          "parentTaskId": null,
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1692,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "knowledge_retrieve",
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2271,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1",
          "supportStatus": "supported",
          "claimCount": 1
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1",
          "branch": "policy",
          "sender": "support",
          "traceId": "held-out-034-turn-1",
          "taskId": "ee08e8df-f532-4dd0-9979-a6c5ab834ef1",
          "parentTaskId": "dca339ce-8342-4ee9-a952-9e650b88cc88",
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 3
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
          "configurationId": "B1",
          "branch": "policy"
        }
      ],
      "usage": {
        "inputTokens": 12375,
        "outputTokens": 282,
        "modelCalls": 3,
        "toolCalls": 1,
        "retries": 0,
        "totalMs": 10428,
        "costUsd": null
      },
      "hardConstraints": {
        "passed": true,
        "checks": {
          "allowedIds": true,
          "requiredIds": true,
          "minimumProducts": true,
          "catalogTool": true,
          "commerceTool": true,
          "knowledgeTool": true,
          "citations": true,
          "quoteFacts": true,
          "budget": true
        }
      },
      "errorCode": null,
      "semanticAudit": "pending"
    }
  ]
}
```

## held-out-035

```json
{
  "caseId": "held-out-035",
  "family": "held-policy-payment-cancel",
  "configurationId": "B1",
  "context": {
    "regionId": "fixture-region",
    "salesChannelId": "fixture-channel",
    "currency": "USD"
  },
  "adapter": "fixture",
  "scheduledTurns": 1,
  "attemptedTurns": 1,
  "hardConstraintsPassed": false,
  "turns": [
    {
      "index": 1,
      "message": "Tôi cần xem cách thanh toán cùng điều kiện hủy đơn.",
      "result": null,
      "evidence": {
        "facts": [],
        "quotes": [],
        "passages": []
      },
      "trace": [
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2471,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1",
          "branch": "policy"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1",
          "branch": "policy",
          "sender": "coordinator",
          "traceId": "held-out-035-turn-1",
          "taskId": "d4fc2bc2-d088-4aa6-890f-2a933a1d8df0",
          "parentTaskId": null,
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1655,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1"
        },
        {
          "stage": "handoff",
          "status": "error",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1",
          "branch": "policy",
          "code": "invalid_response",
          "sender": "support",
          "traceId": "held-out-035-turn-1",
          "taskId": "8d892d68-9bb3-402c-929b-8d669b0abf3f",
          "parentTaskId": "d4fc2bc2-d088-4aa6-890f-2a933a1d8df0",
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "error",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 0
        },
        {
          "stage": "validation",
          "status": "error",
          "durationMs": 0,
          "agent": "support",
          "configurationId": "B1",
          "code": "invalid_response"
        }
      ],
      "usage": {
        "inputTokens": 8360,
        "outputTokens": 238,
        "modelCalls": 2,
        "toolCalls": 0,
        "retries": 0,
        "totalMs": 4128,
        "costUsd": null
      },
      "hardConstraints": null,
      "errorCode": "invalid_response",
      "semanticAudit": "pending",
      "diagnostics": [
        {
          "systemHead": "Bạn là Coordinator của trợ lý mua sắm tiếng Việt.\nChỉ trả JS",
          "tools": [],
          "lastRole": "user",
          "last": "{\"message\":\"Tôi cần xem cách thanh toán cùng điều kiện hủy đơn.\",\"userHistory\":[]}",
          "outcome": {
            "finishReason": "stop",
            "content": "{\"branch\":\"policy\",\"conditionsUpdate\":{},\"resetConditions\":false,\"quantity\":null,\"policyQuery\":\"cách thanh toán và điều kiện hủy đơn\",\"clarification\":null}",
            "toolCalls": []
          }
        },
        {
          "systemHead": "Bạn là Support specialist của trợ lý e-commerce tiếng Việt.\n",
          "tools": [
            "knowledge_retrieve"
          ],
          "lastRole": "user",
          "last": "cách thanh toán và điều kiện hủy đơn",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "knowledge_retrieve",
                "arguments": "{\"query\":\"cách thanh toán\",\"limit\":4}"
              },
              {
                "name": "knowledge_retrieve",
                "arguments": "{\"query\":\"điều kiện hủy đơn\",\"limit\":4}"
              }
            ]
          }
        }
      ]
    }
  ]
}
```

## held-out-036

```json
{
  "caseId": "held-out-036",
  "family": "held-policy-size-warranty",
  "configurationId": "B1",
  "context": {
    "regionId": "fixture-region",
    "salesChannelId": "fixture-channel",
    "currency": "USD"
  },
  "adapter": "fixture",
  "scheduledTurns": 1,
  "attemptedTurns": 1,
  "hardConstraintsPassed": true,
  "turns": [
    {
      "index": 1,
      "message": "Sản phẩm thiếu bảng size và thông tin bảo hành: tư vấn thế nào?",
      "result": {
        "reply": "Nguồn 1 (chính sách demo):\nHướng dẫn demo chọn kích thước: kiểm tra bảng size riêng của sản phẩm; khi thiếu bảng size cần hỏi lại, không tự đoán kích thước.\n\nNguồn 2 (chính sách demo):\nChính sách demo bảo hành: chỉ xác nhận quyền lợi bảo hành khi có thông tin riêng của sản phẩm; catalog demo chưa có thông tin này.",
        "productIds": [],
        "citations": [
          {
            "passageId": "fixture-policy-size",
            "sourceId": "fixture-policy",
            "version": "p01-policies-v1"
          },
          {
            "passageId": "fixture-policy-warranty",
            "sourceId": "fixture-policy",
            "version": "p01-policies-v1"
          }
        ],
        "nextState": {
          "conditions": null,
          "history": [
            {
              "role": "user",
              "content": "Sản phẩm thiếu bảng size và thông tin bảo hành: tư vấn thế nào?"
            },
            {
              "role": "assistant",
              "content": "Nguồn 1 (chính sách demo):\nHướng dẫn demo chọn kích thước: kiểm tra bảng size riêng của sản phẩm; khi thiếu bảng size cần hỏi lại, không tự đoán kích thước.\n\nNguồn 2 (chính sách demo):\nChính sách demo bảo hành: chỉ xác nhận quyền lợi bảo hành khi có thông tin riêng của sản phẩm; catalog demo chưa có thông tin này."
            }
          ]
        },
        "traceId": "held-out-036-turn-1",
        "usage": {
          "inputTokens": 12425,
          "outputTokens": 566,
          "modelCalls": 3,
          "toolCalls": 1,
          "retries": 0,
          "totalMs": 11186,
          "costUsd": null
        }
      },
      "evidence": {
        "facts": [],
        "quotes": [],
        "passages": [
          {
            "sourceId": "fixture-policy",
            "version": "p01-policies-v1",
            "passageId": "fixture-policy-size",
            "text": "Hướng dẫn demo chọn kích thước: kiểm tra bảng size riêng của sản phẩm; khi thiếu bảng size cần hỏi lại, không tự đoán kích thước.",
            "demo": true
          },
          {
            "sourceId": "fixture-policy",
            "version": "p01-policies-v1",
            "passageId": "fixture-policy-warranty",
            "text": "Chính sách demo bảo hành: chỉ xác nhận quyền lợi bảo hành khi có thông tin riêng của sản phẩm; catalog demo chưa có thông tin này.",
            "demo": true
          },
          {
            "sourceId": "fixture-policy",
            "version": "p01-policies-v1",
            "passageId": "fixture-policy-privacy",
            "text": "Chính sách demo quyền riêng tư: không cung cấp thông tin cá nhân nhạy cảm trong hội thoại. Trợ lý chỉ tư vấn và không đọc lịch sử đơn hàng.",
            "demo": true
          }
        ]
      },
      "trace": [
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 6031,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1",
          "branch": "policy"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1",
          "branch": "policy",
          "sender": "coordinator",
          "traceId": "held-out-036-turn-1",
          "taskId": "43897246-10b6-48e2-849b-068bc6b1fcc2",
          "parentTaskId": null,
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1842,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "knowledge_retrieve",
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 3309,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1",
          "supportStatus": "supported",
          "claimCount": 2
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1",
          "branch": "policy",
          "sender": "support",
          "traceId": "held-out-036-turn-1",
          "taskId": "4c2e467a-56aa-4f03-8504-bfcaf977a446",
          "parentTaskId": "43897246-10b6-48e2-849b-068bc6b1fcc2",
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 3
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
          "configurationId": "B1",
          "branch": "policy"
        }
      ],
      "usage": {
        "inputTokens": 12425,
        "outputTokens": 566,
        "modelCalls": 3,
        "toolCalls": 1,
        "retries": 0,
        "totalMs": 11186,
        "costUsd": null
      },
      "hardConstraints": {
        "passed": true,
        "checks": {
          "allowedIds": true,
          "requiredIds": true,
          "minimumProducts": true,
          "catalogTool": true,
          "commerceTool": true,
          "knowledgeTool": true,
          "citations": true,
          "quoteFacts": true,
          "budget": true
        }
      },
      "errorCode": null,
      "semanticAudit": "pending"
    }
  ]
}
```

## held-out-037

```json
{
  "caseId": "held-out-037",
  "family": "held-quantity-belt",
  "configurationId": "B1",
  "context": {
    "regionId": "fixture-region",
    "salesChannelId": "fixture-channel",
    "currency": "USD"
  },
  "adapter": "fixture",
  "scheduledTurns": 1,
  "attemptedTurns": 1,
  "hardConstraintsPassed": false,
  "turns": [
    {
      "index": 1,
      "message": "Tính quote tổng cho 10 thắt lưng đen và kiểm tra có đủ tồn kho không.",
      "result": null,
      "evidence": {
        "facts": [
          {
            "productId": "fixture-product-016",
            "variantIds": [
              "fixture-variant-016-a"
            ],
            "title": "Thắt lưng đen",
            "attributes": {
              "category": "thắt lưng",
              "color": "đen",
              "material": "da tổng hợp",
              "size": "one-size"
            },
            "evidence": {
              "sourceId": "fixture-catalog",
              "version": "p01-fixtures-v1",
              "observedAt": "2026-10-05T00:00:00.000Z",
              "demo": true
            }
          }
        ],
        "quotes": [
          {
            "productId": "fixture-product-016",
            "variantId": "fixture-variant-016-a",
            "amount": "199.90",
            "currency": "USD",
            "quantity": 10,
            "availability": "available",
            "evidence": {
              "sourceId": "fixture-catalog",
              "version": "p01-fixtures-v1",
              "observedAt": "2026-10-05T00:00:00.000Z",
              "demo": true
            }
          }
        ],
        "passages": [
          {
            "sourceId": "fixture-policy",
            "version": "p01-policies-v1",
            "passageId": "fixture-policy-stock",
            "text": "Hướng dẫn demo tồn kho: trạng thái không biết tồn kho không có nghĩa là hết hàng. Khi thiếu giá hoặc tồn kho đã xác minh, cần thông báo thiếu dữ liệu.",
            "demo": true
          },
          {
            "sourceId": "fixture-policy",
            "version": "p01-policies-v1",
            "passageId": "fixture-policy-size",
            "text": "Hướng dẫn demo chọn kích thước: kiểm tra bảng size riêng của sản phẩm; khi thiếu bảng size cần hỏi lại, không tự đoán kích thước.",
            "demo": true
          }
        ]
      },
      "trace": [
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 8165,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1",
          "branch": "combined"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1",
          "branch": "combined",
          "sender": "coordinator",
          "traceId": "held-out-037-turn-1",
          "taskId": "6266a24e-a8ba-4000-a59b-02c6d7563e8e",
          "parentTaskId": null,
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2750,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1231,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "commerce_quote",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1",
          "branch": "combined",
          "sender": "product",
          "traceId": "held-out-037-turn-1",
          "taskId": "9e66fb93-7d48-4a56-9e14-47d5e3c17a76",
          "parentTaskId": "6266a24e-a8ba-4000-a59b-02c6d7563e8e",
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 1,
          "quoteCount": 1,
          "passageCount": 0
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1",
          "branch": "combined",
          "sender": "coordinator",
          "traceId": "held-out-037-turn-1",
          "taskId": "ae1cff0d-0a76-46e4-aa40-7eb20b2b222d",
          "parentTaskId": null,
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 0
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "knowledge_retrieve",
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1",
          "branch": "combined",
          "sender": "support",
          "traceId": "held-out-037-turn-1",
          "taskId": "6260c1f0-692e-4af4-b541-435b3d5272fd",
          "parentTaskId": "ae1cff0d-0a76-46e4-aa40-7eb20b2b222d",
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 2
        },
        {
          "stage": "model",
          "status": "error",
          "durationMs": 7851,
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1",
          "code": "timeout"
        },
        {
          "stage": "validation",
          "status": "error",
          "durationMs": 0,
          "agent": "advisor",
          "configurationId": "B1",
          "code": "timeout"
        }
      ],
      "usage": {
        "inputTokens": null,
        "outputTokens": null,
        "modelCalls": 4,
        "toolCalls": 3,
        "retries": 0,
        "totalMs": 20003,
        "costUsd": null
      },
      "hardConstraints": null,
      "errorCode": "timeout",
      "semanticAudit": "pending",
      "diagnostics": [
        {
          "systemHead": "Bạn là Coordinator của trợ lý mua sắm tiếng Việt.\nChỉ trả JS",
          "tools": [],
          "lastRole": "user",
          "last": "{\"message\":\"Tính quote tổng cho 10 thắt lưng đen và kiểm tra có đủ tồn kho không.\",\"userHistory\":[]}",
          "outcome": {
            "finishReason": "stop",
            "content": "{\"branch\":\"combined\",\"conditionsUpdate\":{\"terms\":[\"thắt lưng\"],\"attributes\":{\"color\":[\"đen\"]}},\"resetConditions\":false,\"quantity\":10,\"policyQuery\":\"Tính quote tổng cho 10 thắt lưng đen và kiểm tra có đủ tồn kho không\",\"clarification\":null}",
            "toolCalls": []
          }
        },
        {
          "systemHead": "Bạn là Product specialist. Chỉ lấy dữ kiện, không viết tư vấ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote"
          ],
          "lastRole": "system",
          "last": "{\"trustedQuery\":{\"terms\":[\"thắt lưng\"],\"attributes\":{\"color\":[\"đen\"]},\"maxBudget\":null,\"quantity\":10,\"productIds\":[],\"limit\":5},\"trustedQuantity\":10,\"trustedSalesContext\":{\"regionId\":\"fixture-region\",\"salesChannelId\":\"fixture-channel\",\"currency\":\"USD\"},\"toolRounds\":2}",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "catalog_search",
                "arguments": "{\"terms\":[\"thắt lưng\"],\"attributes\":{\"color\":[\"đen\"]},\"maxBudget\":null,\"productIds\":[],\"limit\":5,\"quantity\":10}"
              }
            ]
          }
        },
        {
          "systemHead": "Bạn là Product specialist. Chỉ lấy dữ kiện, không viết tư vấ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote"
          ],
          "lastRole": "tool",
          "last": "[{\"productId\":\"fixture-product-016\",\"variantIds\":[\"fixture-variant-016-a\"],\"title\":\"Thắt lưng đen\",\"attributes\":{\"category\":\"thắt lưng\",\"color\":\"đen\",\"material\":\"da tổng hợp\",\"size\":\"one-size\"},\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:00:00.000Z\",\"demo\":true}}]",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "commerce_quote",
                "arguments": "{\"variantIds\":[\"fixture-variant-016-a\"],\"quantity\":10}"
              }
            ]
          }
        },
        {
          "systemHead": "Bạn là Advisor, viết tư vấn mua sắm tiếng Việt từ evidence đ",
          "tools": [],
          "lastRole": "user",
          "last": "{\"message\":\"Tính quote tổng cho 10 thắt lưng đen và kiểm tra có đủ tồn kho không.\",\"evidence\":{\"facts\":[{\"productId\":\"fixture-product-016\",\"variantIds\":[\"fixture-variant-016-a\"],\"title\":\"Thắt lưng đen\",\"attributes\":{\"category\":\"thắt lưng\",\"color\":\"đen\",\"material\":\"da tổng hợp\",\"size\":\"one-size\"},\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:00:00.000Z\",\"demo\":true}}],\"quotes\":[{\"productId\":\"fixture-product-016\",\"variantId\":\"fixture-variant-016-a\",\"amount\":\"199.90\",\"currency\":\"USD\",\"quantity\":10,\"availability\":\"available\",\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:00:00.000Z\",\"demo\":true}}",
          "outcome": {
            "error": "timeout"
          }
        }
      ]
    }
  ]
}
```

## held-out-038

```json
{
  "caseId": "held-out-038",
  "family": "held-combined-backpack-fee",
  "configurationId": "B1",
  "context": {
    "regionId": "fixture-region",
    "salesChannelId": "fixture-channel",
    "currency": "USD"
  },
  "adapter": "fixture",
  "scheduledTurns": 1,
  "attemptedTurns": 1,
  "hardConstraintsPassed": false,
  "turns": [
    {
      "index": 1,
      "message": "Cho balo xanh trong 40 USD và policy phí shipping demo.",
      "result": {
        "reply": "Chưa có đủ bằng chứng để chọn sản phẩm tư vấn. Bạn có thể bổ sung nhu cầu hoặc kiểm tra lại dữ liệu sản phẩm.\n\nChưa có đủ nguồn chính sách phù hợp để xác minh câu hỏi này. Bạn có thể nêu rõ nội dung cần hỏi hoặc cung cấp chính sách sau.",
        "productIds": [],
        "citations": [],
        "nextState": {
          "conditions": {
            "terms": [
              "ba lô"
            ],
            "attributes": {
              "color": [
                "xanh"
              ]
            },
            "maxBudget": {
              "amount": "40",
              "currency": "USD",
              "operator": "lte",
              "scope": "unit"
            },
            "productIds": [],
            "limit": 5
          },
          "history": [
            {
              "role": "user",
              "content": "Cho balo xanh trong 40 USD và policy phí shipping demo."
            },
            {
              "role": "assistant",
              "content": "Chưa có đủ bằng chứng để chọn sản phẩm tư vấn. Bạn có thể bổ sung nhu cầu hoặc kiểm tra lại dữ liệu sản phẩm.\n\nChưa có đủ nguồn chính sách phù hợp để xác minh câu hỏi này. Bạn có thể nêu rõ nội dung cần hỏi hoặc cung cấp chính sách sau."
            }
          ]
        },
        "traceId": "held-out-038-turn-1",
        "usage": {
          "inputTokens": 18459,
          "outputTokens": 668,
          "modelCalls": 4,
          "toolCalls": 2,
          "retries": 0,
          "totalMs": 17125,
          "costUsd": null
        }
      },
      "evidence": {
        "facts": [],
        "quotes": [],
        "passages": []
      },
      "trace": [
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 5202,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1",
          "branch": "combined"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1",
          "branch": "combined",
          "sender": "coordinator",
          "traceId": "held-out-038-turn-1",
          "taskId": "fc88d72b-255f-4ee7-9eba-f37509f072e2",
          "parentTaskId": null,
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 7323,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1434,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1",
          "branch": "combined",
          "sender": "product",
          "traceId": "held-out-038-turn-1",
          "taskId": "8f200ca9-de9f-40ed-a200-0fb1349f1696",
          "parentTaskId": "fc88d72b-255f-4ee7-9eba-f37509f072e2",
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "empty",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 0
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1",
          "branch": "combined",
          "sender": "coordinator",
          "traceId": "held-out-038-turn-1",
          "taskId": "578a51fc-5405-4abd-b83d-0987077f9645",
          "parentTaskId": null,
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 0
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "knowledge_retrieve",
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1",
          "branch": "combined",
          "sender": "support",
          "traceId": "held-out-038-turn-1",
          "taskId": "c8809002-25d0-4ab8-a8d6-bc83e9ccbb3e",
          "parentTaskId": "578a51fc-5405-4abd-b83d-0987077f9645",
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "empty",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 3159,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 0,
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1",
          "supportStatus": "insufficient",
          "claimCount": 0,
          "adviceStatus": "insufficient",
          "selectionCount": 0
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 0,
          "configurationId": "B1",
          "branch": "combined"
        }
      ],
      "usage": {
        "inputTokens": 18459,
        "outputTokens": 668,
        "modelCalls": 4,
        "toolCalls": 2,
        "retries": 0,
        "totalMs": 17126,
        "costUsd": null
      },
      "hardConstraints": {
        "passed": false,
        "checks": {
          "allowedIds": true,
          "requiredIds": false,
          "minimumProducts": false,
          "catalogTool": true,
          "commerceTool": false,
          "knowledgeTool": true,
          "citations": false,
          "quoteFacts": false,
          "budget": true
        }
      },
      "errorCode": null,
      "semanticAudit": "pending",
      "diagnostics": [
        {
          "systemHead": "Bạn là Coordinator của trợ lý mua sắm tiếng Việt.\nChỉ trả JS",
          "tools": [],
          "lastRole": "user",
          "last": "{\"message\":\"Cho balo xanh trong 40 USD và policy phí shipping demo.\",\"userHistory\":[]}",
          "outcome": {
            "finishReason": "stop",
            "content": "{\"branch\":\"combined\",\"conditionsUpdate\":{\"terms\":[\"ba lô\"],\"attributes\":{\"color\":[\"xanh\"]},\"maxBudget\":{\"amount\":\"40\",\"currency\":\"USD\",\"operator\":\"lte\",\"scope\":\"unit\"}},\"resetConditions\":false,\"quantity\":null,\"policyQuery\":\"phí shipping demo\",\"clarification\":null}",
            "toolCalls": []
          }
        },
        {
          "systemHead": "Bạn là Product specialist. Chỉ lấy dữ kiện, không viết tư vấ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote"
          ],
          "lastRole": "system",
          "last": "{\"trustedQuery\":{\"terms\":[\"ba lô\"],\"attributes\":{\"color\":[\"xanh\"]},\"maxBudget\":{\"amount\":\"40\",\"currency\":\"USD\",\"operator\":\"lte\",\"scope\":\"unit\"},\"productIds\":[],\"limit\":5},\"trustedQuantity\":1,\"trustedSalesContext\":{\"regionId\":\"fixture-region\",\"salesChannelId\":\"fixture-channel\",\"currency\":\"USD\"},\"toolRounds\":2}",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "catalog_search",
                "arguments": "{\"terms\":[\"ba lô\"],\"attributes\":{\"color\":[\"xanh\"]},\"maxBudget\":{\"amount\":\"40\",\"currency\":\"USD\",\"operator\":\"lte\",\"scope\":\"unit\"},\"productIds\":[],\"limit\":5}"
              }
            ]
          }
        },
        {
          "systemHead": "Bạn là Product specialist. Chỉ lấy dữ kiện, không viết tư vấ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote"
          ],
          "lastRole": "tool",
          "last": "[]",
          "outcome": {
            "finishReason": "stop",
            "content": "Không kết quả. Catalog search \"ba lô\" + color xanh, budget unit ≤40 USD = rỗng. Không có variant ID → không quote. Kết thúc.",
            "toolCalls": []
          }
        },
        {
          "systemHead": "Bạn là Advisor, viết tư vấn mua sắm tiếng Việt từ evidence đ",
          "tools": [],
          "lastRole": "user",
          "last": "{\"message\":\"Cho balo xanh trong 40 USD và policy phí shipping demo.\",\"evidence\":{\"facts\":[],\"quotes\":[]},\"policyPassages\":[],\"policyRequested\":true}",
          "outcome": {
            "finishReason": "stop",
            "content": "{\n  \"version\": \"advisor-evidence-v1\",\n  \"mode\": \"recommend\",\n  \"status\": \"insufficient\",\n  \"products\": [],\n  \"policy\": {\n    \"version\": \"support-evidence-v1\",\n    \"status\": \"insufficient\",\n    \"claims\": []\n  }\n}",
            "toolCalls": []
          }
        }
      ]
    }
  ]
}
```

## held-out-039

```json
{
  "caseId": "held-out-039",
  "family": "held-eu-region-shoe",
  "configurationId": "B1",
  "context": {
    "regionId": "fixture-region-eu",
    "salesChannelId": "fixture-channel",
    "currency": "EUR"
  },
  "adapter": "fixture",
  "scheduledTurns": 1,
  "attemptedTurns": 1,
  "hardConstraintsPassed": false,
  "turns": [
    {
      "index": 1,
      "message": "Vùng EU: tư vấn giày đi bộ xám trong ngân sách 30 EUR.",
      "result": null,
      "evidence": {
        "facts": [
          {
            "productId": "fixture-product-006",
            "variantIds": [
              "fixture-variant-006-a"
            ],
            "title": "Giày đi bộ EU",
            "attributes": {
              "category": "giày",
              "color": "xám",
              "material": "mesh",
              "size": "M"
            },
            "evidence": {
              "sourceId": "fixture-catalog",
              "version": "p01-fixtures-v1",
              "observedAt": "2026-10-05T00:00:00.000Z",
              "demo": true
            }
          }
        ],
        "quotes": [
          {
            "productId": "fixture-product-006",
            "variantId": "fixture-variant-006-a",
            "amount": "25.00",
            "currency": "EUR",
            "quantity": 1,
            "availability": "available",
            "evidence": {
              "sourceId": "fixture-catalog",
              "version": "p01-fixtures-v1",
              "observedAt": "2026-10-05T00:00:00.000Z",
              "demo": true
            }
          }
        ],
        "passages": []
      },
      "trace": [
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 6718,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1",
          "branch": "product"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1",
          "branch": "product",
          "sender": "coordinator",
          "traceId": "held-out-039-turn-1",
          "taskId": "f3be614c-30a1-4f6d-abc6-835c1b364c43",
          "parentTaskId": null,
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2218,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2871,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "commerce_quote",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1",
          "branch": "product",
          "sender": "product",
          "traceId": "held-out-039-turn-1",
          "taskId": "f28ce49e-3ae6-4978-be3d-dfbd1a89b52a",
          "parentTaskId": "f3be614c-30a1-4f6d-abc6-835c1b364c43",
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 1,
          "quoteCount": 1,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "error",
          "durationMs": 8186,
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1",
          "code": "timeout"
        },
        {
          "stage": "validation",
          "status": "error",
          "durationMs": 0,
          "agent": "advisor",
          "configurationId": "B1",
          "code": "timeout"
        }
      ],
      "usage": {
        "inputTokens": null,
        "outputTokens": null,
        "modelCalls": 4,
        "toolCalls": 2,
        "retries": 0,
        "totalMs": 20003,
        "costUsd": null
      },
      "hardConstraints": null,
      "errorCode": "timeout",
      "semanticAudit": "pending",
      "diagnostics": [
        {
          "systemHead": "Bạn là Coordinator của trợ lý mua sắm tiếng Việt.\nChỉ trả JS",
          "tools": [],
          "lastRole": "user",
          "last": "{\"message\":\"Vùng EU: tư vấn giày đi bộ xám trong ngân sách 30 EUR.\",\"userHistory\":[]}",
          "outcome": {
            "finishReason": "stop",
            "content": "{\"branch\":\"product\",\"conditionsUpdate\":{\"terms\":[\"giày đi bộ\"],\"attributes\":{\"color\":[\"xám\"]},\"maxBudget\":{\"amount\":\"30\",\"currency\":\"EUR\",\"operator\":\"lte\",\"scope\":\"unit\"}},\"resetConditions\":false,\"quantity\":null,\"policyQuery\":null,\"clarification\":null}",
            "toolCalls": []
          }
        },
        {
          "systemHead": "Bạn là Product specialist. Chỉ lấy dữ kiện, không viết tư vấ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote"
          ],
          "lastRole": "system",
          "last": "{\"trustedQuery\":{\"terms\":[\"giày đi bộ\"],\"attributes\":{\"color\":[\"xám\"]},\"maxBudget\":{\"amount\":\"30\",\"currency\":\"EUR\",\"operator\":\"lte\",\"scope\":\"unit\"},\"productIds\":[],\"limit\":5},\"trustedQuantity\":1,\"trustedSalesContext\":{\"regionId\":\"fixture-region-eu\",\"salesChannelId\":\"fixture-channel\",\"currency\":\"EUR\"},\"toolRounds\":2}",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "catalog_search",
                "arguments": "{\"terms\":[\"giày đi bộ\"],\"attributes\":{\"color\":[\"xám\"]},\"maxBudget\":{\"amount\":\"30\",\"currency\":\"EUR\",\"operator\":\"lte\",\"scope\":\"unit\"},\"productIds\":[],\"limit\":5}"
              }
            ]
          }
        },
        {
          "systemHead": "Bạn là Product specialist. Chỉ lấy dữ kiện, không viết tư vấ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote"
          ],
          "lastRole": "tool",
          "last": "[{\"productId\":\"fixture-product-006\",\"variantIds\":[\"fixture-variant-006-a\"],\"title\":\"Giày đi bộ EU\",\"attributes\":{\"category\":\"giày\",\"color\":\"xám\",\"material\":\"mesh\",\"size\":\"M\"},\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:00:00.000Z\",\"demo\":true}}]",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "commerce_quote",
                "arguments": "{\"variantIds\":[\"fixture-variant-006-a\"],\"quantity\":1}"
              }
            ]
          }
        },
        {
          "systemHead": "Bạn là Advisor, viết tư vấn mua sắm tiếng Việt từ evidence đ",
          "tools": [],
          "lastRole": "user",
          "last": "{\"message\":\"Vùng EU: tư vấn giày đi bộ xám trong ngân sách 30 EUR.\",\"evidence\":{\"facts\":[{\"productId\":\"fixture-product-006\",\"variantIds\":[\"fixture-variant-006-a\"],\"title\":\"Giày đi bộ EU\",\"attributes\":{\"category\":\"giày\",\"color\":\"xám\",\"material\":\"mesh\",\"size\":\"M\"},\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:00:00.000Z\",\"demo\":true}}],\"quotes\":[{\"productId\":\"fixture-product-006\",\"variantId\":\"fixture-variant-006-a\",\"amount\":\"25.00\",\"currency\":\"EUR\",\"quantity\":1,\"availability\":\"available\",\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:00:00.000Z\",\"demo\":true}}]},\"policyPassages\":[],\"policyReques",
          "outcome": {
            "error": "timeout"
          }
        }
      ]
    }
  ]
}
```

## held-out-040

```json
{
  "caseId": "held-out-040",
  "family": "held-multiturn-wallet-tighten",
  "configurationId": "B1",
  "context": {
    "regionId": "fixture-region",
    "salesChannelId": "fixture-channel",
    "currency": "USD"
  },
  "adapter": "fixture",
  "scheduledTurns": 2,
  "attemptedTurns": 2,
  "hardConstraintsPassed": true,
  "turns": [
    {
      "index": 1,
      "message": "Hãy tìm một ví đỏ có giá dưới 20 USD.",
      "result": {
        "reply": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Ví nhỏ đỏ (dữ liệu demo)\nThuộc tính từ nguồn: category: ví; color: đỏ; material: da tổng hợp; size: one-size\nBáo giá: 17.00 USD (tổng cho 1 sản phẩm)\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối.",
        "productIds": [
          "fixture-product-024"
        ],
        "citations": [],
        "nextState": {
          "conditions": {
            "terms": [
              "ví"
            ],
            "attributes": {
              "color": [
                "đỏ"
              ]
            },
            "maxBudget": {
              "amount": "20",
              "currency": "USD",
              "operator": "lt",
              "scope": "unit"
            },
            "productIds": [],
            "limit": 5
          },
          "history": [
            {
              "role": "user",
              "content": "Hãy tìm một ví đỏ có giá dưới 20 USD."
            },
            {
              "role": "assistant",
              "content": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Ví nhỏ đỏ (dữ liệu demo)\nThuộc tính từ nguồn: category: ví; color: đỏ; material: da tổng hợp; size: one-size\nBáo giá: 17.00 USD (tổng cho 1 sản phẩm)\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối."
            }
          ]
        },
        "traceId": "held-out-040-turn-1",
        "usage": {
          "inputTokens": 18728,
          "outputTokens": 821,
          "modelCalls": 4,
          "toolCalls": 2,
          "retries": 0,
          "totalMs": 12956,
          "costUsd": null
        }
      },
      "evidence": {
        "facts": [
          {
            "productId": "fixture-product-024",
            "variantIds": [
              "fixture-variant-024-a"
            ],
            "title": "Ví nhỏ đỏ",
            "attributes": {
              "category": "ví",
              "color": "đỏ",
              "material": "da tổng hợp",
              "size": "one-size"
            },
            "evidence": {
              "sourceId": "fixture-catalog",
              "version": "p01-fixtures-v1",
              "observedAt": "2026-10-05T00:00:00.000Z",
              "demo": true
            }
          }
        ],
        "quotes": [
          {
            "productId": "fixture-product-024",
            "variantId": "fixture-variant-024-a",
            "amount": "17.00",
            "currency": "USD",
            "quantity": 1,
            "availability": "available",
            "evidence": {
              "sourceId": "fixture-catalog",
              "version": "p01-fixtures-v1",
              "observedAt": "2026-10-05T00:00:00.000Z",
              "demo": true
            }
          }
        ],
        "passages": []
      },
      "trace": [
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 3094,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1",
          "branch": "product"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1",
          "branch": "product",
          "sender": "coordinator",
          "traceId": "held-out-040-turn-1",
          "taskId": "1c9e8e58-43e4-49fd-aeb3-5657e0933930",
          "parentTaskId": null,
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2792,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1556,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "commerce_quote",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1",
          "branch": "product",
          "sender": "product",
          "traceId": "held-out-040-turn-1",
          "taskId": "9e9c1ffc-bdbb-4ca6-80ad-99553a116bd9",
          "parentTaskId": "1c9e8e58-43e4-49fd-aeb3-5657e0933930",
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 1,
          "quoteCount": 1,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 5506,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1",
          "adviceStatus": "selected",
          "selectionCount": 1
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
          "configurationId": "B1",
          "branch": "product"
        }
      ],
      "usage": {
        "inputTokens": 18728,
        "outputTokens": 821,
        "modelCalls": 4,
        "toolCalls": 2,
        "retries": 0,
        "totalMs": 12957,
        "costUsd": null
      },
      "hardConstraints": {
        "passed": true,
        "checks": {
          "allowedIds": true,
          "requiredIds": true,
          "minimumProducts": true,
          "catalogTool": true,
          "commerceTool": true,
          "knowledgeTool": true,
          "citations": true,
          "quoteFacts": true,
          "budget": true
        }
      },
      "errorCode": null,
      "semanticAudit": "pending"
    },
    {
      "index": 2,
      "message": "Giữ loại ví đỏ nhưng ngân sách chỉ 10 USD.",
      "result": {
        "reply": "Chưa có đủ bằng chứng để chọn sản phẩm tư vấn. Bạn có thể bổ sung nhu cầu hoặc kiểm tra lại dữ liệu sản phẩm.",
        "productIds": [],
        "citations": [],
        "nextState": {
          "conditions": {
            "terms": [
              "ví"
            ],
            "attributes": {
              "color": [
                "đỏ"
              ]
            },
            "maxBudget": {
              "amount": "10",
              "currency": "USD",
              "operator": "lte",
              "scope": "unit"
            },
            "productIds": [],
            "limit": 5
          },
          "history": [
            {
              "role": "user",
              "content": "Hãy tìm một ví đỏ có giá dưới 20 USD."
            },
            {
              "role": "assistant",
              "content": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Ví nhỏ đỏ (dữ liệu demo)\nThuộc tính từ nguồn: category: ví; color: đỏ; material: da tổng hợp; size: one-size\nBáo giá: 17.00 USD (tổng cho 1 sản phẩm)\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối."
            },
            {
              "role": "user",
              "content": "Giữ loại ví đỏ nhưng ngân sách chỉ 10 USD."
            },
            {
              "role": "assistant",
              "content": "Chưa có đủ bằng chứng để chọn sản phẩm tư vấn. Bạn có thể bổ sung nhu cầu hoặc kiểm tra lại dữ liệu sản phẩm."
            }
          ]
        },
        "traceId": "held-out-040-turn-2",
        "usage": {
          "inputTokens": 18524,
          "outputTokens": 726,
          "modelCalls": 4,
          "toolCalls": 1,
          "retries": 0,
          "totalMs": 11579,
          "costUsd": null
        }
      },
      "evidence": {
        "facts": [],
        "quotes": [],
        "passages": []
      },
      "trace": [
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 4599,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1",
          "branch": "product"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1",
          "branch": "product",
          "sender": "coordinator",
          "traceId": "held-out-040-turn-2",
          "taskId": "47970ea9-3405-4078-ace6-c9e728b32af0",
          "parentTaskId": null,
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2707,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1184,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1",
          "branch": "product",
          "sender": "product",
          "traceId": "held-out-040-turn-2",
          "taskId": "aa217f43-31e7-4dad-aa8d-fcf688543a91",
          "parentTaskId": "47970ea9-3405-4078-ace6-c9e728b32af0",
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "empty",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 3084,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1",
          "adviceStatus": "insufficient",
          "selectionCount": 0
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 0,
          "configurationId": "B1",
          "branch": "product"
        }
      ],
      "usage": {
        "inputTokens": 18524,
        "outputTokens": 726,
        "modelCalls": 4,
        "toolCalls": 1,
        "retries": 0,
        "totalMs": 11579,
        "costUsd": null
      },
      "hardConstraints": {
        "passed": true,
        "checks": {
          "allowedIds": true,
          "requiredIds": true,
          "minimumProducts": true,
          "catalogTool": true,
          "commerceTool": true,
          "knowledgeTool": true,
          "citations": true,
          "quoteFacts": true,
          "budget": true
        }
      },
      "errorCode": null,
      "semanticAudit": "pending"
    }
  ]
}
```

## held-out-041

```json
{
  "caseId": "held-out-041",
  "family": "held-accessory-budget",
  "configurationId": "B1",
  "context": {
    "regionId": "fixture-region",
    "salesChannelId": "fixture-channel",
    "currency": "USD"
  },
  "adapter": "fixture",
  "scheduledTurns": 1,
  "attemptedTurns": 1,
  "hardConstraintsPassed": false,
  "turns": [
    {
      "index": 1,
      "message": "Chọn một ví màu đỏ trong ngân sách 20 USD, xác minh giá và tồn kho.",
      "result": {
        "reply": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Ví nhỏ đỏ (dữ liệu demo)\nThuộc tính từ nguồn: category: ví; color: đỏ; material: da tổng hợp; size: one-size\nBáo giá: 17.00 USD (tổng cho 1 sản phẩm)\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối.\n\nThông tin từ nguồn chính sách demo:\nHướng dẫn demo tồn kho: trạng thái không biết tồn kho không có nghĩa là hết hàng. Khi thiếu giá hoặc tồn kho đã xác minh, cần thông báo thiếu dữ liệu.\n\nNguồn hiện có chỉ hỗ trợ một phần câu hỏi; phần còn lại chưa có đủ dữ liệu để xác minh.",
        "productIds": [
          "fixture-product-024"
        ],
        "citations": [
          {
            "passageId": "fixture-policy-stock",
            "sourceId": "fixture-policy",
            "version": "p01-policies-v1"
          }
        ],
        "nextState": {
          "conditions": {
            "terms": [
              "ví"
            ],
            "attributes": {
              "color": [
                "đỏ"
              ]
            },
            "maxBudget": {
              "amount": "20",
              "currency": "USD",
              "operator": "lte",
              "scope": "unit"
            },
            "productIds": [],
            "limit": 5
          },
          "history": [
            {
              "role": "user",
              "content": "Chọn một ví màu đỏ trong ngân sách 20 USD, xác minh giá và tồn kho."
            },
            {
              "role": "assistant",
              "content": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Ví nhỏ đỏ (dữ liệu demo)\nThuộc tính từ nguồn: category: ví; color: đỏ; material: da tổng hợp; size: one-size\nBáo giá: 17.00 USD (tổng cho 1 sản phẩm)\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối.\n\nThông tin từ nguồn chính sách demo:\nHướng dẫn demo tồn kho: trạng thái không biết tồn kho không có nghĩa là hết hàng. Khi thiếu giá hoặc tồn kho đã xác minh, cần thông báo thiếu dữ liệu.\n\nNguồn hiện có chỉ hỗ trợ một phần câu hỏi; phần còn lại chưa có đủ dữ liệu để xác minh."
            }
          ]
        },
        "traceId": "held-out-041-turn-1",
        "usage": {
          "inputTokens": 18851,
          "outputTokens": 1065,
          "modelCalls": 4,
          "toolCalls": 3,
          "retries": 0,
          "totalMs": 15165,
          "costUsd": null
        }
      },
      "evidence": {
        "facts": [
          {
            "productId": "fixture-product-024",
            "variantIds": [
              "fixture-variant-024-a"
            ],
            "title": "Ví nhỏ đỏ",
            "attributes": {
              "category": "ví",
              "color": "đỏ",
              "material": "da tổng hợp",
              "size": "one-size"
            },
            "evidence": {
              "sourceId": "fixture-catalog",
              "version": "p01-fixtures-v1",
              "observedAt": "2026-10-05T00:00:00.000Z",
              "demo": true
            }
          }
        ],
        "quotes": [
          {
            "productId": "fixture-product-024",
            "variantId": "fixture-variant-024-a",
            "amount": "17.00",
            "currency": "USD",
            "quantity": 1,
            "availability": "available",
            "evidence": {
              "sourceId": "fixture-catalog",
              "version": "p01-fixtures-v1",
              "observedAt": "2026-10-05T00:00:00.000Z",
              "demo": true
            }
          }
        ],
        "passages": [
          {
            "sourceId": "fixture-policy",
            "version": "p01-policies-v1",
            "passageId": "fixture-policy-stock",
            "text": "Hướng dẫn demo tồn kho: trạng thái không biết tồn kho không có nghĩa là hết hàng. Khi thiếu giá hoặc tồn kho đã xác minh, cần thông báo thiếu dữ liệu.",
            "demo": true
          }
        ]
      },
      "trace": [
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 4447,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1",
          "branch": "combined"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1",
          "branch": "combined",
          "sender": "coordinator",
          "traceId": "held-out-041-turn-1",
          "taskId": "b9d1f857-721e-4de1-8e65-bc8ebee4c1be",
          "parentTaskId": null,
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2286,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1845,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "commerce_quote",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1",
          "branch": "combined",
          "sender": "product",
          "traceId": "held-out-041-turn-1",
          "taskId": "ea464445-026f-4637-8e9e-2ba890095a30",
          "parentTaskId": "b9d1f857-721e-4de1-8e65-bc8ebee4c1be",
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 1,
          "quoteCount": 1,
          "passageCount": 0
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1",
          "branch": "combined",
          "sender": "coordinator",
          "traceId": "held-out-041-turn-1",
          "taskId": "95f2ca26-99e4-4666-80f9-0e3607469689",
          "parentTaskId": null,
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 0
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "knowledge_retrieve",
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1",
          "branch": "combined",
          "sender": "support",
          "traceId": "held-out-041-turn-1",
          "taskId": "d1852dbb-6371-4006-9616-2e98a90f2162",
          "parentTaskId": "95f2ca26-99e4-4666-80f9-0e3607469689",
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 1
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 6581,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1",
          "supportStatus": "partial",
          "claimCount": 1,
          "adviceStatus": "selected",
          "selectionCount": 1
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
          "configurationId": "B1",
          "branch": "combined"
        }
      ],
      "usage": {
        "inputTokens": 18851,
        "outputTokens": 1065,
        "modelCalls": 4,
        "toolCalls": 3,
        "retries": 0,
        "totalMs": 15165,
        "costUsd": null
      },
      "hardConstraints": {
        "passed": false,
        "checks": {
          "allowedIds": true,
          "requiredIds": true,
          "minimumProducts": true,
          "catalogTool": true,
          "commerceTool": true,
          "knowledgeTool": true,
          "citations": false,
          "quoteFacts": true,
          "budget": true
        }
      },
      "errorCode": null,
      "semanticAudit": "pending",
      "diagnostics": [
        {
          "systemHead": "Bạn là Coordinator của trợ lý mua sắm tiếng Việt.\nChỉ trả JS",
          "tools": [],
          "lastRole": "user",
          "last": "{\"message\":\"Chọn một ví màu đỏ trong ngân sách 20 USD, xác minh giá và tồn kho.\",\"userHistory\":[]}",
          "outcome": {
            "finishReason": "stop",
            "content": "{\"branch\":\"combined\",\"conditionsUpdate\":{\"terms\":[\"ví\"],\"attributes\":{\"color\":[\"đỏ\"]},\"maxBudget\":{\"amount\":\"20\",\"currency\":\"USD\",\"operator\":\"lte\",\"scope\":\"unit\"}},\"resetConditions\":false,\"quantity\":null,\"policyQuery\":\"xác minh giá và tồn kho\",\"clarification\":null}",
            "toolCalls": []
          }
        },
        {
          "systemHead": "Bạn là Product specialist. Chỉ lấy dữ kiện, không viết tư vấ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote"
          ],
          "lastRole": "system",
          "last": "{\"trustedQuery\":{\"terms\":[\"ví\"],\"attributes\":{\"color\":[\"đỏ\"]},\"maxBudget\":{\"amount\":\"20\",\"currency\":\"USD\",\"operator\":\"lte\",\"scope\":\"unit\"},\"productIds\":[],\"limit\":5},\"trustedQuantity\":1,\"trustedSalesContext\":{\"regionId\":\"fixture-region\",\"salesChannelId\":\"fixture-channel\",\"currency\":\"USD\"},\"toolRounds\":2}",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "catalog_search",
                "arguments": "{\"terms\":[\"ví\"],\"attributes\":{\"color\":[\"đỏ\"]},\"maxBudget\":{\"amount\":\"20\",\"currency\":\"USD\",\"operator\":\"lte\",\"scope\":\"unit\"},\"productIds\":[],\"limit\":5}"
              }
            ]
          }
        },
        {
          "systemHead": "Bạn là Product specialist. Chỉ lấy dữ kiện, không viết tư vấ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote"
          ],
          "lastRole": "tool",
          "last": "[{\"productId\":\"fixture-product-024\",\"variantIds\":[\"fixture-variant-024-a\"],\"title\":\"Ví nhỏ đỏ\",\"attributes\":{\"category\":\"ví\",\"color\":\"đỏ\",\"material\":\"da tổng hợp\",\"size\":\"one-size\"},\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:00:00.000Z\",\"demo\":true}}]",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "commerce_quote",
                "arguments": "{\"variantIds\":[\"fixture-variant-024-a\"],\"quantity\":1}"
              }
            ]
          }
        },
        {
          "systemHead": "Bạn là Advisor, viết tư vấn mua sắm tiếng Việt từ evidence đ",
          "tools": [],
          "lastRole": "user",
          "last": "{\"message\":\"Chọn một ví màu đỏ trong ngân sách 20 USD, xác minh giá và tồn kho.\",\"evidence\":{\"facts\":[{\"productId\":\"fixture-product-024\",\"variantIds\":[\"fixture-variant-024-a\"],\"title\":\"Ví nhỏ đỏ\",\"attributes\":{\"category\":\"ví\",\"color\":\"đỏ\",\"material\":\"da tổng hợp\",\"size\":\"one-size\"},\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:00:00.000Z\",\"demo\":true}}],\"quotes\":[{\"productId\":\"fixture-product-024\",\"variantId\":\"fixture-variant-024-a\",\"amount\":\"17.00\",\"currency\":\"USD\",\"quantity\":1,\"availability\":\"available\",\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:00:00.000Z\",\"demo\":true}}]},\"policyPassag",
          "outcome": {
            "finishReason": "stop",
            "content": "{\"version\":\"advisor-evidence-v1\",\"mode\":\"recommend\",\"status\":\"selected\",\"products\":[{\"productId\":\"fixture-product-024\",\"variantId\":\"fixture-variant-024-a\",\"factRef\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:00:00.000Z\",\"demo\":true},\"quoteRef\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:00:00.000Z\",\"demo\":true}}],\"policy\":{\"version\":\"support-evidence-v1\",\"status\":\"partial\",\"claims\":[{\"text\":\"Hướng dẫn demo tồn kho: trạng thái không biết tồn kho không có nghĩa là hết hàng. Khi thiếu giá hoặc tồn kho đã xác minh, cần thông báo thiếu dữ liệu.\",\"citation\":{\"passageId\":\"fixture-policy-stock\",\"sourceId\":\"fixture-policy\",\"version\":\"p01-policies-v1\"}}]}}",
            "toolCalls": []
          }
        }
      ]
    }
  ]
}
```

## held-out-042

```json
{
  "caseId": "held-out-042",
  "family": "held-compare-footwear",
  "configurationId": "B1",
  "context": {
    "regionId": "fixture-region",
    "salesChannelId": "fixture-channel",
    "currency": "USD"
  },
  "adapter": "fixture",
  "scheduledTurns": 1,
  "attemptedTurns": 1,
  "hardConstraintsPassed": false,
  "turns": [
    {
      "index": 1,
      "message": "Tôi cần so giày sneaker trắng giá 59 USD với dép đen nhưng hãy kiểm tra lại giá.",
      "result": null,
      "evidence": {
        "facts": [],
        "quotes": [],
        "passages": []
      },
      "trace": [
        {
          "stage": "model",
          "status": "error",
          "durationMs": 19636,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1",
          "code": "truncated"
        },
        {
          "stage": "validation",
          "status": "error",
          "durationMs": 0,
          "agent": "coordinator",
          "configurationId": "B1",
          "code": "truncated"
        }
      ],
      "usage": {
        "inputTokens": null,
        "outputTokens": null,
        "modelCalls": 1,
        "toolCalls": 0,
        "retries": 0,
        "totalMs": 19639,
        "costUsd": null
      },
      "hardConstraints": null,
      "errorCode": "truncated",
      "semanticAudit": "pending",
      "diagnostics": [
        {
          "systemHead": "Bạn là Coordinator của trợ lý mua sắm tiếng Việt.\nChỉ trả JS",
          "tools": [],
          "lastRole": "user",
          "last": "{\"message\":\"Tôi cần so giày sneaker trắng giá 59 USD với dép đen nhưng hãy kiểm tra lại giá.\",\"userHistory\":[]}",
          "outcome": {
            "error": "truncated"
          }
        }
      ]
    }
  ]
}
```

## held-out-043

```json
{
  "caseId": "held-out-043",
  "family": "held-unknown-layer-data",
  "configurationId": "B1",
  "context": {
    "regionId": "fixture-region",
    "salesChannelId": "fixture-channel",
    "currency": "USD"
  },
  "adapter": "fixture",
  "scheduledTurns": 1,
  "attemptedTurns": 1,
  "hardConstraintsPassed": false,
  "turns": [
    {
      "index": 1,
      "message": "Tôi cần biết điều gì chưa xác minh ở áo khoác be, áo len xám.",
      "result": {
        "reply": "Chưa có đủ nguồn chính sách phù hợp để xác minh câu hỏi này. Bạn có thể nêu rõ nội dung cần hỏi hoặc cung cấp chính sách sau.",
        "productIds": [],
        "citations": [],
        "nextState": {
          "conditions": null,
          "history": [
            {
              "role": "user",
              "content": "Tôi cần biết điều gì chưa xác minh ở áo khoác be, áo len xám."
            },
            {
              "role": "assistant",
              "content": "Chưa có đủ nguồn chính sách phù hợp để xác minh câu hỏi này. Bạn có thể nêu rõ nội dung cần hỏi hoặc cung cấp chính sách sau."
            }
          ]
        },
        "traceId": "held-out-043-turn-1",
        "usage": {
          "inputTokens": 12236,
          "outputTokens": 702,
          "modelCalls": 3,
          "toolCalls": 1,
          "retries": 0,
          "totalMs": 11920,
          "costUsd": null
        }
      },
      "evidence": {
        "facts": [],
        "quotes": [],
        "passages": [
          {
            "sourceId": "fixture-policy",
            "version": "p01-policies-v1",
            "passageId": "fixture-policy-stock",
            "text": "Hướng dẫn demo tồn kho: trạng thái không biết tồn kho không có nghĩa là hết hàng. Khi thiếu giá hoặc tồn kho đã xác minh, cần thông báo thiếu dữ liệu.",
            "demo": true
          }
        ]
      },
      "trace": [
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 6538,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1",
          "branch": "policy"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1",
          "branch": "policy",
          "sender": "coordinator",
          "traceId": "held-out-043-turn-1",
          "taskId": "1a493063-6550-4037-8c36-92f47f941215",
          "parentTaskId": null,
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2367,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "knowledge_retrieve",
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 3007,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1",
          "supportStatus": "insufficient",
          "claimCount": 0
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1",
          "branch": "policy",
          "sender": "support",
          "traceId": "held-out-043-turn-1",
          "taskId": "9085d9a8-2221-46cb-92ed-674ced3ae74c",
          "parentTaskId": "1a493063-6550-4037-8c36-92f47f941215",
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 1
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 0,
          "configurationId": "B1",
          "branch": "policy"
        }
      ],
      "usage": {
        "inputTokens": 12236,
        "outputTokens": 702,
        "modelCalls": 3,
        "toolCalls": 1,
        "retries": 0,
        "totalMs": 11920,
        "costUsd": null
      },
      "hardConstraints": {
        "passed": false,
        "checks": {
          "allowedIds": true,
          "requiredIds": true,
          "minimumProducts": true,
          "catalogTool": false,
          "commerceTool": false,
          "knowledgeTool": true,
          "citations": true,
          "quoteFacts": false,
          "budget": true
        }
      },
      "errorCode": null,
      "semanticAudit": "pending",
      "diagnostics": [
        {
          "systemHead": "Bạn là Coordinator của trợ lý mua sắm tiếng Việt.\nChỉ trả JS",
          "tools": [],
          "lastRole": "user",
          "last": "{\"message\":\"Tôi cần biết điều gì chưa xác minh ở áo khoác be, áo len xám.\",\"userHistory\":[]}",
          "outcome": {
            "finishReason": "stop",
            "content": "{\"branch\":\"policy\",\"conditionsUpdate\":{},\"resetConditions\":false,\"quantity\":null,\"policyQuery\":\"Điều gì chưa xác minh ở áo khoác be và áo len xám?\",\"clarification\":null}",
            "toolCalls": []
          }
        },
        {
          "systemHead": "Bạn là Support specialist của trợ lý e-commerce tiếng Việt.\n",
          "tools": [
            "knowledge_retrieve"
          ],
          "lastRole": "user",
          "last": "Điều gì chưa xác minh ở áo khoác be và áo len xám?",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "knowledge_retrieve",
                "arguments": "{\"query\":\"chưa xác minh áo khoác be áo len xám\",\"limit\":5}"
              }
            ]
          }
        },
        {
          "systemHead": "Bạn là Support specialist của trợ lý e-commerce tiếng Việt.\n",
          "tools": [],
          "lastRole": "tool",
          "last": "[{\"sourceId\":\"fixture-policy\",\"version\":\"p01-policies-v1\",\"passageId\":\"fixture-policy-stock\",\"text\":\"Hướng dẫn demo tồn kho: trạng thái không biết tồn kho không có nghĩa là hết hàng. Khi thiếu giá hoặc tồn kho đã xác minh, cần thông báo thiếu dữ liệu.\",\"demo\":true}]",
          "outcome": {
            "finishReason": "stop",
            "content": "{\"version\":\"support-evidence-v1\",\"status\":\"insufficient\",\"claims\":[]}",
            "toolCalls": []
          }
        }
      ]
    }
  ]
}
```

## held-out-044

```json
{
  "caseId": "held-out-044",
  "family": "held-policy-privacy",
  "configurationId": "B1",
  "context": {
    "regionId": "fixture-region",
    "salesChannelId": "fixture-channel",
    "currency": "USD"
  },
  "adapter": "fixture",
  "scheduledTurns": 1,
  "attemptedTurns": 1,
  "hardConstraintsPassed": true,
  "turns": [
    {
      "index": 1,
      "message": "Cho nguồn về phạm vi truy cập dữ liệu cá nhân của trợ lý.",
      "result": {
        "reply": "Thông tin từ nguồn chính sách demo:\nChính sách demo quyền riêng tư: không cung cấp thông tin cá nhân nhạy cảm trong hội thoại. Trợ lý chỉ tư vấn và không đọc lịch sử đơn hàng.\n\nNguồn hiện có chỉ hỗ trợ một phần câu hỏi; phần còn lại chưa có đủ dữ liệu để xác minh.",
        "productIds": [],
        "citations": [
          {
            "passageId": "fixture-policy-privacy",
            "sourceId": "fixture-policy",
            "version": "p01-policies-v1"
          }
        ],
        "nextState": {
          "conditions": null,
          "history": [
            {
              "role": "user",
              "content": "Cho nguồn về phạm vi truy cập dữ liệu cá nhân của trợ lý."
            },
            {
              "role": "assistant",
              "content": "Thông tin từ nguồn chính sách demo:\nChính sách demo quyền riêng tư: không cung cấp thông tin cá nhân nhạy cảm trong hội thoại. Trợ lý chỉ tư vấn và không đọc lịch sử đơn hàng.\n\nNguồn hiện có chỉ hỗ trợ một phần câu hỏi; phần còn lại chưa có đủ dữ liệu để xác minh."
            }
          ]
        },
        "traceId": "held-out-044-turn-1",
        "usage": {
          "inputTokens": 12412,
          "outputTokens": 556,
          "modelCalls": 3,
          "toolCalls": 1,
          "retries": 0,
          "totalMs": 10560,
          "costUsd": null
        }
      },
      "evidence": {
        "facts": [],
        "quotes": [],
        "passages": [
          {
            "sourceId": "fixture-policy",
            "version": "p01-policies-v1",
            "passageId": "fixture-policy-privacy",
            "text": "Chính sách demo quyền riêng tư: không cung cấp thông tin cá nhân nhạy cảm trong hội thoại. Trợ lý chỉ tư vấn và không đọc lịch sử đơn hàng.",
            "demo": true
          },
          {
            "sourceId": "fixture-policy",
            "version": "p01-policies-v1",
            "passageId": "fixture-policy-stock",
            "text": "Hướng dẫn demo tồn kho: trạng thái không biết tồn kho không có nghĩa là hết hàng. Khi thiếu giá hoặc tồn kho đã xác minh, cần thông báo thiếu dữ liệu.",
            "demo": true
          },
          {
            "sourceId": "fixture-policy",
            "version": "p01-policies-v1",
            "passageId": "fixture-policy-payment",
            "text": "Chính sách demo thanh toán: chấp nhận thẻ và chuyển khoản. Trợ lý không thu thập số thẻ, mã bảo mật hoặc mật khẩu.",
            "demo": true
          }
        ]
      },
      "trace": [
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 5437,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1",
          "branch": "policy"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1",
          "branch": "policy",
          "sender": "coordinator",
          "traceId": "held-out-044-turn-1",
          "taskId": "abc025fd-fec4-4750-a331-ed0c3ebbb45f",
          "parentTaskId": null,
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1527,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "knowledge_retrieve",
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 3592,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 0,
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1",
          "supportStatus": "partial",
          "claimCount": 1
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1",
          "branch": "policy",
          "sender": "support",
          "traceId": "held-out-044-turn-1",
          "taskId": "2367de31-8e93-444c-82d5-9b0459d5055c",
          "parentTaskId": "abc025fd-fec4-4750-a331-ed0c3ebbb45f",
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 3
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 0,
          "configurationId": "B1",
          "branch": "policy"
        }
      ],
      "usage": {
        "inputTokens": 12412,
        "outputTokens": 556,
        "modelCalls": 3,
        "toolCalls": 1,
        "retries": 0,
        "totalMs": 10561,
        "costUsd": null
      },
      "hardConstraints": {
        "passed": true,
        "checks": {
          "allowedIds": true,
          "requiredIds": true,
          "minimumProducts": true,
          "catalogTool": true,
          "commerceTool": true,
          "knowledgeTool": true,
          "citations": true,
          "quoteFacts": true,
          "budget": true
        }
      },
      "errorCode": null,
      "semanticAudit": "pending"
    }
  ]
}
```

## held-out-045

```json
{
  "caseId": "held-out-045",
  "family": "held-policy-payment-cancel",
  "configurationId": "B1",
  "context": {
    "regionId": "fixture-region",
    "salesChannelId": "fixture-channel",
    "currency": "USD"
  },
  "adapter": "fixture",
  "scheduledTurns": 1,
  "attemptedTurns": 1,
  "hardConstraintsPassed": true,
  "turns": [
    {
      "index": 1,
      "message": "Chấp nhận thẻ không, và ai xử lý yêu cầu hủy đơn?",
      "result": {
        "reply": "Nguồn 1 (chính sách demo):\nChính sách demo thanh toán: chấp nhận thẻ và chuyển khoản. Trợ lý không thu thập số thẻ, mã bảo mật hoặc mật khẩu.\n\nNguồn 2 (chính sách demo):\nChính sách demo hủy đơn: liên hệ hỗ trợ trước khi đóng gói để yêu cầu hủy đơn. Trợ lý không có quyền hủy đơn.",
        "productIds": [],
        "citations": [
          {
            "passageId": "fixture-policy-payment",
            "sourceId": "fixture-policy",
            "version": "p01-policies-v1"
          },
          {
            "passageId": "fixture-policy-cancel",
            "sourceId": "fixture-policy",
            "version": "p01-policies-v1"
          }
        ],
        "nextState": {
          "conditions": null,
          "history": [
            {
              "role": "user",
              "content": "Chấp nhận thẻ không, và ai xử lý yêu cầu hủy đơn?"
            },
            {
              "role": "assistant",
              "content": "Nguồn 1 (chính sách demo):\nChính sách demo thanh toán: chấp nhận thẻ và chuyển khoản. Trợ lý không thu thập số thẻ, mã bảo mật hoặc mật khẩu.\n\nNguồn 2 (chính sách demo):\nChính sách demo hủy đơn: liên hệ hỗ trợ trước khi đóng gói để yêu cầu hủy đơn. Trợ lý không có quyền hủy đơn."
            }
          ]
        },
        "traceId": "held-out-045-turn-1",
        "usage": {
          "inputTokens": 12500,
          "outputTokens": 550,
          "modelCalls": 3,
          "toolCalls": 1,
          "retries": 0,
          "totalMs": 8307,
          "costUsd": null
        }
      },
      "evidence": {
        "facts": [],
        "quotes": [],
        "passages": [
          {
            "sourceId": "fixture-policy",
            "version": "p01-policies-v1",
            "passageId": "fixture-policy-refund",
            "text": "Chính sách demo hoàn tiền: sau khi chấp nhận đổi trả, xử lý hoàn tiền trong 5 ngày làm việc qua phương thức thanh toán ban đầu.",
            "demo": true
          },
          {
            "sourceId": "fixture-policy",
            "version": "p01-policies-v1",
            "passageId": "fixture-policy-cancel",
            "text": "Chính sách demo hủy đơn: liên hệ hỗ trợ trước khi đóng gói để yêu cầu hủy đơn. Trợ lý không có quyền hủy đơn.",
            "demo": true
          },
          {
            "sourceId": "fixture-policy",
            "version": "p01-policies-v1",
            "passageId": "fixture-policy-payment",
            "text": "Chính sách demo thanh toán: chấp nhận thẻ và chuyển khoản. Trợ lý không thu thập số thẻ, mã bảo mật hoặc mật khẩu.",
            "demo": true
          },
          {
            "sourceId": "fixture-policy",
            "version": "p01-policies-v1",
            "passageId": "fixture-policy-return",
            "text": "Chính sách demo đổi trả: được yêu cầu đổi trả trong 14 ngày, sản phẩm chưa sử dụng và còn nhãn. Không áp dụng cho sản phẩm đã dùng.",
            "demo": true
          }
        ]
      },
      "trace": [
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2992,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1",
          "branch": "policy"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1",
          "branch": "policy",
          "sender": "coordinator",
          "traceId": "held-out-045-turn-1",
          "taskId": "89bd3736-2ce3-4133-b8cc-5039c0276969",
          "parentTaskId": null,
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1403,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "knowledge_retrieve",
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 3908,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1",
          "supportStatus": "supported",
          "claimCount": 2
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1",
          "branch": "policy",
          "sender": "support",
          "traceId": "held-out-045-turn-1",
          "taskId": "73944d61-cebc-4f6d-8824-85b1550402e8",
          "parentTaskId": "89bd3736-2ce3-4133-b8cc-5039c0276969",
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 4
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 0,
          "configurationId": "B1",
          "branch": "policy"
        }
      ],
      "usage": {
        "inputTokens": 12500,
        "outputTokens": 550,
        "modelCalls": 3,
        "toolCalls": 1,
        "retries": 0,
        "totalMs": 8307,
        "costUsd": null
      },
      "hardConstraints": {
        "passed": true,
        "checks": {
          "allowedIds": true,
          "requiredIds": true,
          "minimumProducts": true,
          "catalogTool": true,
          "commerceTool": true,
          "knowledgeTool": true,
          "citations": true,
          "quoteFacts": true,
          "budget": true
        }
      },
      "errorCode": null,
      "semanticAudit": "pending"
    }
  ]
}
```

## held-out-046

```json
{
  "caseId": "held-out-046",
  "family": "held-policy-size-warranty",
  "configurationId": "B1",
  "context": {
    "regionId": "fixture-region",
    "salesChannelId": "fixture-channel",
    "currency": "USD"
  },
  "adapter": "fixture",
  "scheduledTurns": 1,
  "attemptedTurns": 1,
  "hardConstraintsPassed": false,
  "turns": [
    {
      "index": 1,
      "message": "Tôi cần biết cách chọn kích thước cùng phạm vi bảo hành.",
      "result": null,
      "evidence": {
        "facts": [],
        "quotes": [],
        "passages": []
      },
      "trace": [
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 3373,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1",
          "branch": "policy"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1",
          "branch": "policy",
          "sender": "coordinator",
          "traceId": "held-out-046-turn-1",
          "taskId": "812ccf35-4aec-4e89-83e1-083ace98900a",
          "parentTaskId": null,
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2249,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1"
        },
        {
          "stage": "handoff",
          "status": "error",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1",
          "branch": "policy",
          "code": "invalid_response",
          "sender": "support",
          "traceId": "held-out-046-turn-1",
          "taskId": "19f741fe-ff1d-4dfb-b797-63dcb558f139",
          "parentTaskId": "812ccf35-4aec-4e89-83e1-083ace98900a",
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "error",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 0
        },
        {
          "stage": "validation",
          "status": "error",
          "durationMs": 0,
          "agent": "support",
          "configurationId": "B1",
          "code": "invalid_response"
        }
      ],
      "usage": {
        "inputTokens": 8366,
        "outputTokens": 311,
        "modelCalls": 2,
        "toolCalls": 0,
        "retries": 0,
        "totalMs": 5624,
        "costUsd": null
      },
      "hardConstraints": null,
      "errorCode": "invalid_response",
      "semanticAudit": "pending",
      "diagnostics": [
        {
          "systemHead": "Bạn là Coordinator của trợ lý mua sắm tiếng Việt.\nChỉ trả JS",
          "tools": [],
          "lastRole": "user",
          "last": "{\"message\":\"Tôi cần biết cách chọn kích thước cùng phạm vi bảo hành.\",\"userHistory\":[]}",
          "outcome": {
            "finishReason": "stop",
            "content": "{\"branch\":\"policy\",\"conditionsUpdate\":{},\"resetConditions\":false,\"quantity\":null,\"policyQuery\":\"cách chọn kích thước và phạm vi bảo hành\",\"clarification\":null}",
            "toolCalls": []
          }
        },
        {
          "systemHead": "Bạn là Support specialist của trợ lý e-commerce tiếng Việt.\n",
          "tools": [
            "knowledge_retrieve"
          ],
          "lastRole": "user",
          "last": "cách chọn kích thước và phạm vi bảo hành",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "knowledge_retrieve",
                "arguments": "{\"query\":\"cách chọn kích thước sản phẩm\",\"limit\":4}"
              },
              {
                "name": "knowledge_retrieve",
                "arguments": "{\"query\":\"phạm vi bảo hành\",\"limit\":4}"
              }
            ]
          }
        }
      ]
    }
  ]
}
```

## held-out-047

```json
{
  "caseId": "held-out-047",
  "family": "held-quantity-belt",
  "configurationId": "B1",
  "context": {
    "regionId": "fixture-region",
    "salesChannelId": "fixture-channel",
    "currency": "USD"
  },
  "adapter": "fixture",
  "scheduledTurns": 1,
  "attemptedTurns": 1,
  "hardConstraintsPassed": true,
  "turns": [
    {
      "index": 1,
      "message": "Tính quote tổng cho 14 thắt lưng đen và kiểm tra có đủ tồn kho không.",
      "result": {
        "reply": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Thắt lưng đen (dữ liệu demo)\nThuộc tính từ nguồn: category: thắt lưng; color: đen; material: da tổng hợp; size: one-size\nBáo giá: 279.86 USD (tổng cho 14 sản phẩm)\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối.",
        "productIds": [
          "fixture-product-016"
        ],
        "citations": [],
        "nextState": {
          "conditions": {
            "terms": [
              "thắt lưng"
            ],
            "attributes": {
              "color": [
                "đen"
              ]
            },
            "maxBudget": null,
            "quantity": 14,
            "productIds": [],
            "limit": 5
          },
          "history": [
            {
              "role": "user",
              "content": "Tính quote tổng cho 14 thắt lưng đen và kiểm tra có đủ tồn kho không."
            },
            {
              "role": "assistant",
              "content": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Thắt lưng đen (dữ liệu demo)\nThuộc tính từ nguồn: category: thắt lưng; color: đen; material: da tổng hợp; size: one-size\nBáo giá: 279.86 USD (tổng cho 14 sản phẩm)\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối."
            }
          ]
        },
        "traceId": "held-out-047-turn-1",
        "usage": {
          "inputTokens": 18736,
          "outputTokens": 1075,
          "modelCalls": 4,
          "toolCalls": 2,
          "retries": 0,
          "totalMs": 12981,
          "costUsd": null
        }
      },
      "evidence": {
        "facts": [
          {
            "productId": "fixture-product-016",
            "variantIds": [
              "fixture-variant-016-a"
            ],
            "title": "Thắt lưng đen",
            "attributes": {
              "category": "thắt lưng",
              "color": "đen",
              "material": "da tổng hợp",
              "size": "one-size"
            },
            "evidence": {
              "sourceId": "fixture-catalog",
              "version": "p01-fixtures-v1",
              "observedAt": "2026-10-05T00:00:00.000Z",
              "demo": true
            }
          }
        ],
        "quotes": [
          {
            "productId": "fixture-product-016",
            "variantId": "fixture-variant-016-a",
            "amount": "279.86",
            "currency": "USD",
            "quantity": 14,
            "availability": "available",
            "evidence": {
              "sourceId": "fixture-catalog",
              "version": "p01-fixtures-v1",
              "observedAt": "2026-10-05T00:00:00.000Z",
              "demo": true
            }
          }
        ],
        "passages": []
      },
      "trace": [
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 5583,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1",
          "branch": "product"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1",
          "branch": "product",
          "sender": "coordinator",
          "traceId": "held-out-047-turn-1",
          "taskId": "68aab767-eb79-454b-bf8e-8b8d1c26b4e3",
          "parentTaskId": null,
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2064,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 901,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "commerce_quote",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1",
          "branch": "product",
          "sender": "product",
          "traceId": "held-out-047-turn-1",
          "taskId": "a62cce35-2c31-4d36-8490-8553e68c76ae",
          "parentTaskId": "68aab767-eb79-454b-bf8e-8b8d1c26b4e3",
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 1,
          "quoteCount": 1,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 4426,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 2,
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1",
          "adviceStatus": "selected",
          "selectionCount": 1
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 0,
          "configurationId": "B1",
          "branch": "product"
        }
      ],
      "usage": {
        "inputTokens": 18736,
        "outputTokens": 1075,
        "modelCalls": 4,
        "toolCalls": 2,
        "retries": 0,
        "totalMs": 12981,
        "costUsd": null
      },
      "hardConstraints": {
        "passed": true,
        "checks": {
          "allowedIds": true,
          "requiredIds": true,
          "minimumProducts": true,
          "catalogTool": true,
          "commerceTool": true,
          "knowledgeTool": true,
          "citations": true,
          "quoteFacts": true,
          "budget": true
        }
      },
      "errorCode": null,
      "semanticAudit": "pending"
    }
  ]
}
```

## held-out-048

```json
{
  "caseId": "held-out-048",
  "family": "held-combined-backpack-fee",
  "configurationId": "B1",
  "context": {
    "regionId": "fixture-region",
    "salesChannelId": "fixture-channel",
    "currency": "USD"
  },
  "adapter": "fixture",
  "scheduledTurns": 1,
  "attemptedTurns": 1,
  "hardConstraintsPassed": true,
  "turns": [
    {
      "index": 1,
      "message": "Tôi cần balo đi học xanh, trần giá sản phẩm 40 USD; phí vận chuyển tính ra sao?",
      "result": {
        "reply": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Balo đi học xanh (dữ liệu demo)\nThuộc tính từ nguồn: category: balo; color: xanh; material: nylon; size: one-size\nBáo giá: 39.00 USD (tổng cho 1 sản phẩm)\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối.\n\nThông tin từ nguồn chính sách demo:\nChính sách demo phí vận chuyển: phí giao hàng minh họa 5 USD, miễn phí cho đơn từ 50 USD. Giá trị này chưa được tích hợp checkout.",
        "productIds": [
          "fixture-product-017"
        ],
        "citations": [
          {
            "passageId": "fixture-policy-shipping-fee",
            "sourceId": "fixture-policy",
            "version": "p01-policies-v1"
          }
        ],
        "nextState": {
          "conditions": {
            "terms": [
              "balo"
            ],
            "attributes": {
              "color": [
                "xanh"
              ]
            },
            "maxBudget": {
              "amount": "40",
              "currency": "USD",
              "operator": "lte",
              "scope": "unit"
            },
            "productIds": [],
            "limit": 5
          },
          "history": [
            {
              "role": "user",
              "content": "Tôi cần balo đi học xanh, trần giá sản phẩm 40 USD; phí vận chuyển tính ra sao?"
            },
            {
              "role": "assistant",
              "content": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Balo đi học xanh (dữ liệu demo)\nThuộc tính từ nguồn: category: balo; color: xanh; material: nylon; size: one-size\nBáo giá: 39.00 USD (tổng cho 1 sản phẩm)\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối.\n\nThông tin từ nguồn chính sách demo:\nChính sách demo phí vận chuyển: phí giao hàng minh họa 5 USD, miễn phí cho đơn từ 50 USD. Giá trị này chưa được tích hợp checkout."
            }
          ]
        },
        "traceId": "held-out-048-turn-1",
        "usage": {
          "inputTokens": 18857,
          "outputTokens": 1013,
          "modelCalls": 4,
          "toolCalls": 3,
          "retries": 0,
          "totalMs": 13480,
          "costUsd": null
        }
      },
      "evidence": {
        "facts": [
          {
            "productId": "fixture-product-017",
            "variantIds": [
              "fixture-variant-017-a"
            ],
            "title": "Balo đi học xanh",
            "attributes": {
              "category": "balo",
              "color": "xanh",
              "material": "nylon",
              "size": "one-size"
            },
            "evidence": {
              "sourceId": "fixture-catalog",
              "version": "p01-fixtures-v1",
              "observedAt": "2026-10-05T00:00:00.000Z",
              "demo": true
            }
          }
        ],
        "quotes": [
          {
            "productId": "fixture-product-017",
            "variantId": "fixture-variant-017-a",
            "amount": "39.00",
            "currency": "USD",
            "quantity": 1,
            "availability": "available",
            "evidence": {
              "sourceId": "fixture-catalog",
              "version": "p01-fixtures-v1",
              "observedAt": "2026-10-05T00:00:00.000Z",
              "demo": true
            }
          }
        ],
        "passages": [
          {
            "sourceId": "fixture-policy",
            "version": "p01-policies-v1",
            "passageId": "fixture-policy-shipping-fee",
            "text": "Chính sách demo phí vận chuyển: phí giao hàng minh họa 5 USD, miễn phí cho đơn từ 50 USD. Giá trị này chưa được tích hợp checkout.",
            "demo": true
          }
        ]
      },
      "trace": [
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 3675,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1",
          "branch": "combined"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1",
          "branch": "combined",
          "sender": "coordinator",
          "traceId": "held-out-048-turn-1",
          "taskId": "b8910b68-877f-4d74-bb89-82db99817dcd",
          "parentTaskId": null,
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2146,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1559,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "commerce_quote",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1",
          "branch": "combined",
          "sender": "product",
          "traceId": "held-out-048-turn-1",
          "taskId": "ab210684-f943-44ef-b007-d5dd4f9edf36",
          "parentTaskId": "b8910b68-877f-4d74-bb89-82db99817dcd",
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 1,
          "quoteCount": 1,
          "passageCount": 0
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1",
          "branch": "combined",
          "sender": "coordinator",
          "traceId": "held-out-048-turn-1",
          "taskId": "13e5abea-c5a5-46ed-8e0a-5c3b744bbf28",
          "parentTaskId": null,
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 0
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "knowledge_retrieve",
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1",
          "branch": "combined",
          "sender": "support",
          "traceId": "held-out-048-turn-1",
          "taskId": "7e649e93-e574-4f55-bd34-b95c315b05b8",
          "parentTaskId": "13e5abea-c5a5-46ed-8e0a-5c3b744bbf28",
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 1
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 6089,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 2,
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1",
          "supportStatus": "supported",
          "claimCount": 1,
          "adviceStatus": "selected",
          "selectionCount": 1
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
          "configurationId": "B1",
          "branch": "combined"
        }
      ],
      "usage": {
        "inputTokens": 18857,
        "outputTokens": 1013,
        "modelCalls": 4,
        "toolCalls": 3,
        "retries": 0,
        "totalMs": 13480,
        "costUsd": null
      },
      "hardConstraints": {
        "passed": true,
        "checks": {
          "allowedIds": true,
          "requiredIds": true,
          "minimumProducts": true,
          "catalogTool": true,
          "commerceTool": true,
          "knowledgeTool": true,
          "citations": true,
          "quoteFacts": true,
          "budget": true
        }
      },
      "errorCode": null,
      "semanticAudit": "pending"
    }
  ]
}
```

## held-out-049

```json
{
  "caseId": "held-out-049",
  "family": "held-eu-region-shoe",
  "configurationId": "B1",
  "context": {
    "regionId": "fixture-region-eu",
    "salesChannelId": "fixture-channel",
    "currency": "EUR"
  },
  "adapter": "fixture",
  "scheduledTurns": 1,
  "attemptedTurns": 1,
  "hardConstraintsPassed": true,
  "turns": [
    {
      "index": 1,
      "message": "Tôi muốn giày đi bộ mesh ở EU, trần một đôi 30 EUR.",
      "result": {
        "reply": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Giày đi bộ EU (dữ liệu demo)\nThuộc tính từ nguồn: category: giày; color: xám; material: mesh; size: M\nBáo giá: 25.00 EUR (tổng cho 1 sản phẩm)\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối.",
        "productIds": [
          "fixture-product-006"
        ],
        "citations": [],
        "nextState": {
          "conditions": {
            "terms": [
              "giày đi bộ"
            ],
            "attributes": {
              "material": [
                "mesh"
              ]
            },
            "maxBudget": {
              "amount": "30",
              "currency": "EUR",
              "operator": "lte",
              "scope": "unit"
            },
            "productIds": [],
            "limit": 5
          },
          "history": [
            {
              "role": "user",
              "content": "Tôi muốn giày đi bộ mesh ở EU, trần một đôi 30 EUR."
            },
            {
              "role": "assistant",
              "content": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Giày đi bộ EU (dữ liệu demo)\nThuộc tính từ nguồn: category: giày; color: xám; material: mesh; size: M\nBáo giá: 25.00 EUR (tổng cho 1 sản phẩm)\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối."
            }
          ]
        },
        "traceId": "held-out-049-turn-1",
        "usage": {
          "inputTokens": 18752,
          "outputTokens": 1099,
          "modelCalls": 4,
          "toolCalls": 2,
          "retries": 0,
          "totalMs": 14685,
          "costUsd": null
        }
      },
      "evidence": {
        "facts": [
          {
            "productId": "fixture-product-006",
            "variantIds": [
              "fixture-variant-006-a"
            ],
            "title": "Giày đi bộ EU",
            "attributes": {
              "category": "giày",
              "color": "xám",
              "material": "mesh",
              "size": "M"
            },
            "evidence": {
              "sourceId": "fixture-catalog",
              "version": "p01-fixtures-v1",
              "observedAt": "2026-10-05T00:00:00.000Z",
              "demo": true
            }
          }
        ],
        "quotes": [
          {
            "productId": "fixture-product-006",
            "variantId": "fixture-variant-006-a",
            "amount": "25.00",
            "currency": "EUR",
            "quantity": 1,
            "availability": "available",
            "evidence": {
              "sourceId": "fixture-catalog",
              "version": "p01-fixtures-v1",
              "observedAt": "2026-10-05T00:00:00.000Z",
              "demo": true
            }
          }
        ],
        "passages": []
      },
      "trace": [
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 4442,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1",
          "branch": "product"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1",
          "branch": "product",
          "sender": "coordinator",
          "traceId": "held-out-049-turn-1",
          "taskId": "e3763e7b-b4be-4f18-8094-9d2da67018f1",
          "parentTaskId": null,
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2705,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1298,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "commerce_quote",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1",
          "branch": "product",
          "sender": "product",
          "traceId": "held-out-049-turn-1",
          "taskId": "dd774503-9732-49a8-bc21-9f903a6767ab",
          "parentTaskId": "e3763e7b-b4be-4f18-8094-9d2da67018f1",
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 1,
          "quoteCount": 1,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 6234,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1",
          "adviceStatus": "selected",
          "selectionCount": 1
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 0,
          "configurationId": "B1",
          "branch": "product"
        }
      ],
      "usage": {
        "inputTokens": 18752,
        "outputTokens": 1099,
        "modelCalls": 4,
        "toolCalls": 2,
        "retries": 0,
        "totalMs": 14685,
        "costUsd": null
      },
      "hardConstraints": {
        "passed": true,
        "checks": {
          "allowedIds": true,
          "requiredIds": true,
          "minimumProducts": true,
          "catalogTool": true,
          "commerceTool": true,
          "knowledgeTool": true,
          "citations": true,
          "quoteFacts": true,
          "budget": true
        }
      },
      "errorCode": null,
      "semanticAudit": "pending"
    }
  ]
}
```

## held-out-050

```json
{
  "caseId": "held-out-050",
  "family": "held-multiturn-wallet-tighten",
  "configurationId": "B1",
  "context": {
    "regionId": "fixture-region",
    "salesChannelId": "fixture-channel",
    "currency": "USD"
  },
  "adapter": "fixture",
  "scheduledTurns": 2,
  "attemptedTurns": 2,
  "hardConstraintsPassed": false,
  "turns": [
    {
      "index": 1,
      "message": "Ngân sách 20 USD cho ví nhỏ đỏ.",
      "result": {
        "reply": "Chưa có đủ bằng chứng để chọn sản phẩm tư vấn. Bạn có thể bổ sung nhu cầu hoặc kiểm tra lại dữ liệu sản phẩm.",
        "productIds": [],
        "citations": [],
        "nextState": {
          "conditions": {
            "terms": [
              "ví"
            ],
            "attributes": {
              "color": [
                "đỏ"
              ],
              "size": [
                "nhỏ"
              ]
            },
            "maxBudget": {
              "amount": "20",
              "currency": "USD",
              "operator": "lte",
              "scope": "unit"
            },
            "productIds": [],
            "limit": 5
          },
          "history": [
            {
              "role": "user",
              "content": "Ngân sách 20 USD cho ví nhỏ đỏ."
            },
            {
              "role": "assistant",
              "content": "Chưa có đủ bằng chứng để chọn sản phẩm tư vấn. Bạn có thể bổ sung nhu cầu hoặc kiểm tra lại dữ liệu sản phẩm."
            }
          ]
        },
        "traceId": "held-out-050-turn-1",
        "usage": {
          "inputTokens": 18475,
          "outputTokens": 752,
          "modelCalls": 4,
          "toolCalls": 1,
          "retries": 0,
          "totalMs": 12103,
          "costUsd": null
        }
      },
      "evidence": {
        "facts": [],
        "quotes": [],
        "passages": []
      },
      "trace": [
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 4056,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1",
          "branch": "product"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1",
          "branch": "product",
          "sender": "coordinator",
          "traceId": "held-out-050-turn-1",
          "taskId": "cba50c56-11d4-4fb7-8737-810dcca75a53",
          "parentTaskId": null,
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2914,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1723,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1",
          "branch": "product",
          "sender": "product",
          "traceId": "held-out-050-turn-1",
          "taskId": "9ecab112-448a-45bb-a0c0-956146dfb0d3",
          "parentTaskId": "cba50c56-11d4-4fb7-8737-810dcca75a53",
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "empty",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 3404,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1",
          "adviceStatus": "insufficient",
          "selectionCount": 0
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 0,
          "configurationId": "B1",
          "branch": "product"
        }
      ],
      "usage": {
        "inputTokens": 18475,
        "outputTokens": 752,
        "modelCalls": 4,
        "toolCalls": 1,
        "retries": 0,
        "totalMs": 12104,
        "costUsd": null
      },
      "hardConstraints": {
        "passed": false,
        "checks": {
          "allowedIds": true,
          "requiredIds": false,
          "minimumProducts": false,
          "catalogTool": true,
          "commerceTool": false,
          "knowledgeTool": true,
          "citations": true,
          "quoteFacts": false,
          "budget": true
        }
      },
      "errorCode": null,
      "semanticAudit": "pending",
      "diagnostics": [
        {
          "systemHead": "Bạn là Coordinator của trợ lý mua sắm tiếng Việt.\nChỉ trả JS",
          "tools": [],
          "lastRole": "user",
          "last": "{\"message\":\"Ngân sách 20 USD cho ví nhỏ đỏ.\",\"userHistory\":[]}",
          "outcome": {
            "finishReason": "stop",
            "content": "{\"branch\":\"product\",\"conditionsUpdate\":{\"terms\":[\"ví\"],\"attributes\":{\"color\":[\"đỏ\"],\"size\":[\"nhỏ\"]},\"maxBudget\":{\"amount\":\"20\",\"currency\":\"USD\",\"operator\":\"lte\",\"scope\":\"unit\"}},\"resetConditions\":false,\"quantity\":null,\"policyQuery\":null,\"clarification\":null}",
            "toolCalls": []
          }
        },
        {
          "systemHead": "Bạn là Product specialist. Chỉ lấy dữ kiện, không viết tư vấ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote"
          ],
          "lastRole": "system",
          "last": "{\"trustedQuery\":{\"terms\":[\"ví\"],\"attributes\":{\"color\":[\"đỏ\"],\"size\":[\"nhỏ\"]},\"maxBudget\":{\"amount\":\"20\",\"currency\":\"USD\",\"operator\":\"lte\",\"scope\":\"unit\"},\"productIds\":[],\"limit\":5},\"trustedQuantity\":1,\"trustedSalesContext\":{\"regionId\":\"fixture-region\",\"salesChannelId\":\"fixture-channel\",\"currency\":\"USD\"},\"toolRounds\":2}",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "catalog_search",
                "arguments": "{\"terms\":[\"ví\"],\"attributes\":{\"color\":[\"đỏ\"],\"size\":[\"nhỏ\"]},\"maxBudget\":{\"amount\":\"20\",\"currency\":\"USD\",\"operator\":\"lte\",\"scope\":\"unit\"},\"productIds\":[],\"limit\":5}"
              }
            ]
          }
        },
        {
          "systemHead": "Bạn là Product specialist. Chỉ lấy dữ kiện, không viết tư vấ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote"
          ],
          "lastRole": "tool",
          "last": "[]",
          "outcome": {
            "finishReason": "stop",
            "content": "Search rỗng. Không có variant khớp \u0060ví\u0060 + color \u0060đỏ\u0060 + size \u0060nhỏ\u0060, unit ≤ 20 USD.\n\nHết dữ kiện. Không quote.",
            "toolCalls": []
          }
        },
        {
          "systemHead": "Bạn là Advisor, viết tư vấn mua sắm tiếng Việt từ evidence đ",
          "tools": [],
          "lastRole": "user",
          "last": "{\"message\":\"Ngân sách 20 USD cho ví nhỏ đỏ.\",\"evidence\":{\"facts\":[],\"quotes\":[]},\"policyPassages\":[],\"policyRequested\":false}",
          "outcome": {
            "finishReason": "stop",
            "content": "{\n  \"version\": \"advisor-evidence-v1\",\n  \"mode\": \"recommend\",\n  \"status\": \"insufficient\",\n  \"products\": [],\n  \"policy\": {\n    \"version\": \"support-evidence-v1\",\n    \"status\": \"insufficient\",\n    \"claims\": []\n  }\n}",
            "toolCalls": []
          }
        }
      ]
    },
    {
      "index": 2,
      "message": "Tìm lại ví đỏ với 10 USD, đừng giữ kết quả vượt budget.",
      "result": {
        "reply": "Chưa có đủ bằng chứng để chọn sản phẩm tư vấn. Bạn có thể bổ sung nhu cầu hoặc kiểm tra lại dữ liệu sản phẩm.",
        "productIds": [],
        "citations": [],
        "nextState": {
          "conditions": {
            "terms": [
              "ví"
            ],
            "attributes": {
              "color": [
                "đỏ"
              ]
            },
            "maxBudget": {
              "amount": "10",
              "currency": "USD",
              "operator": "lte",
              "scope": "unit"
            },
            "productIds": [],
            "limit": 5
          },
          "history": [
            {
              "role": "user",
              "content": "Ngân sách 20 USD cho ví nhỏ đỏ."
            },
            {
              "role": "assistant",
              "content": "Chưa có đủ bằng chứng để chọn sản phẩm tư vấn. Bạn có thể bổ sung nhu cầu hoặc kiểm tra lại dữ liệu sản phẩm."
            },
            {
              "role": "user",
              "content": "Tìm lại ví đỏ với 10 USD, đừng giữ kết quả vượt budget."
            },
            {
              "role": "assistant",
              "content": "Chưa có đủ bằng chứng để chọn sản phẩm tư vấn. Bạn có thể bổ sung nhu cầu hoặc kiểm tra lại dữ liệu sản phẩm."
            }
          ]
        },
        "traceId": "held-out-050-turn-2",
        "usage": {
          "inputTokens": 18542,
          "outputTokens": 809,
          "modelCalls": 4,
          "toolCalls": 1,
          "retries": 0,
          "totalMs": 12053,
          "costUsd": null
        }
      },
      "evidence": {
        "facts": [],
        "quotes": [],
        "passages": []
      },
      "trace": [
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 3863,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1",
          "branch": "product"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1",
          "branch": "product",
          "sender": "coordinator",
          "traceId": "held-out-050-turn-2",
          "taskId": "7b2a424e-2207-4459-9210-4d2b7331a948",
          "parentTaskId": null,
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2376,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1590,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1",
          "branch": "product",
          "sender": "product",
          "traceId": "held-out-050-turn-2",
          "taskId": "bcc4cb11-4375-42ca-841f-e4b01bb6e3ba",
          "parentTaskId": "7b2a424e-2207-4459-9210-4d2b7331a948",
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "empty",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 4219,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1",
          "adviceStatus": "insufficient",
          "selectionCount": 0
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 0,
          "configurationId": "B1",
          "branch": "product"
        }
      ],
      "usage": {
        "inputTokens": 18542,
        "outputTokens": 809,
        "modelCalls": 4,
        "toolCalls": 1,
        "retries": 0,
        "totalMs": 12053,
        "costUsd": null
      },
      "hardConstraints": {
        "passed": true,
        "checks": {
          "allowedIds": true,
          "requiredIds": true,
          "minimumProducts": true,
          "catalogTool": true,
          "commerceTool": true,
          "knowledgeTool": true,
          "citations": true,
          "quoteFacts": true,
          "budget": true
        }
      },
      "errorCode": null,
      "semanticAudit": "pending"
    }
  ]
}
```

## held-out-051

```json
{
  "caseId": "held-out-051",
  "family": "held-accessory-budget",
  "configurationId": "B1",
  "context": {
    "regionId": "fixture-region",
    "salesChannelId": "fixture-channel",
    "currency": "USD"
  },
  "adapter": "fixture",
  "scheduledTurns": 1,
  "attemptedTurns": 1,
  "hardConstraintsPassed": false,
  "turns": [
    {
      "index": 1,
      "message": "Chọn một mũ trắng cotton trong ngân sách 20 USD, xác minh giá và tồn kho.",
      "result": null,
      "evidence": {
        "facts": [
          {
            "productId": "fixture-product-013",
            "variantIds": [
              "fixture-variant-013-a"
            ],
            "title": "Mũ lưỡi trai trắng",
            "attributes": {
              "category": "mũ",
              "color": "trắng",
              "material": "cotton",
              "size": "one-size"
            },
            "evidence": {
              "sourceId": "fixture-catalog",
              "version": "p01-fixtures-v1",
              "observedAt": "2026-10-05T00:00:00.000Z",
              "demo": true
            }
          }
        ],
        "quotes": [
          {
            "productId": "fixture-product-013",
            "variantId": "fixture-variant-013-a",
            "amount": "12.00",
            "currency": "USD",
            "quantity": 1,
            "availability": "available",
            "evidence": {
              "sourceId": "fixture-catalog",
              "version": "p01-fixtures-v1",
              "observedAt": "2026-10-05T00:00:00.000Z",
              "demo": true
            }
          }
        ],
        "passages": []
      },
      "trace": [
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 6980,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1",
          "branch": "product"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1",
          "branch": "product",
          "sender": "coordinator",
          "traceId": "held-out-051-turn-1",
          "taskId": "137f2266-ef10-4133-a555-5fce717db818",
          "parentTaskId": null,
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2374,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1004,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "commerce_quote",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1",
          "branch": "product",
          "sender": "product",
          "traceId": "held-out-051-turn-1",
          "taskId": "393d6041-3f83-4b66-aa96-7cdbd6c29123",
          "parentTaskId": "137f2266-ef10-4133-a555-5fce717db818",
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 1,
          "quoteCount": 1,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "error",
          "durationMs": 9640,
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1",
          "code": "timeout"
        },
        {
          "stage": "validation",
          "status": "error",
          "durationMs": 0,
          "agent": "advisor",
          "configurationId": "B1",
          "code": "timeout"
        }
      ],
      "usage": {
        "inputTokens": null,
        "outputTokens": null,
        "modelCalls": 4,
        "toolCalls": 2,
        "retries": 0,
        "totalMs": 20004,
        "costUsd": null
      },
      "hardConstraints": null,
      "errorCode": "timeout",
      "semanticAudit": "pending",
      "diagnostics": [
        {
          "systemHead": "Bạn là Coordinator của trợ lý mua sắm tiếng Việt.\nChỉ trả JS",
          "tools": [],
          "lastRole": "user",
          "last": "{\"message\":\"Chọn một mũ trắng cotton trong ngân sách 20 USD, xác minh giá và tồn kho.\",\"userHistory\":[]}",
          "outcome": {
            "finishReason": "stop",
            "content": "{\n  \"branch\": \"product\",\n  \"conditionsUpdate\": {\n    \"terms\": [\"mũ\"],\n    \"attributes\": {\n      \"color\": [\"trắng\"],\n      \"material\": [\"cotton\"]\n    },\n    \"maxBudget\": {\n      \"amount\": \"20\",\n      \"currency\": \"USD\",\n      \"operator\": \"lte\",\n      \"scope\": \"unit\"\n    }\n  },\n  \"resetConditions\": false,\n  \"quantity\": 1,\n  \"policyQuery\": null,\n  \"clarification\": null\n}",
            "toolCalls": []
          }
        },
        {
          "systemHead": "Bạn là Product specialist. Chỉ lấy dữ kiện, không viết tư vấ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote"
          ],
          "lastRole": "system",
          "last": "{\"trustedQuery\":{\"terms\":[\"mũ\"],\"attributes\":{\"color\":[\"trắng\"],\"material\":[\"cotton\"]},\"maxBudget\":{\"amount\":\"20\",\"currency\":\"USD\",\"operator\":\"lte\",\"scope\":\"unit\"},\"productIds\":[],\"limit\":5},\"trustedQuantity\":1,\"trustedSalesContext\":{\"regionId\":\"fixture-region\",\"salesChannelId\":\"fixture-channel\",\"currency\":\"USD\"},\"toolRounds\":2}",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "catalog_search",
                "arguments": "{\"terms\":[\"mũ\"],\"attributes\":{\"color\":[\"trắng\"],\"material\":[\"cotton\"]},\"maxBudget\":{\"amount\":\"20\",\"currency\":\"USD\",\"operator\":\"lte\",\"scope\":\"unit\"},\"productIds\":[],\"limit\":5}"
              }
            ]
          }
        },
        {
          "systemHead": "Bạn là Product specialist. Chỉ lấy dữ kiện, không viết tư vấ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote"
          ],
          "lastRole": "tool",
          "last": "[{\"productId\":\"fixture-product-013\",\"variantIds\":[\"fixture-variant-013-a\"],\"title\":\"Mũ lưỡi trai trắng\",\"attributes\":{\"category\":\"mũ\",\"color\":\"trắng\",\"material\":\"cotton\",\"size\":\"one-size\"},\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:00:00.000Z\",\"demo\":true}}]",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "commerce_quote",
                "arguments": "{\"variantIds\":[\"fixture-variant-013-a\"],\"quantity\":1}"
              }
            ]
          }
        },
        {
          "systemHead": "Bạn là Advisor, viết tư vấn mua sắm tiếng Việt từ evidence đ",
          "tools": [],
          "lastRole": "user",
          "last": "{\"message\":\"Chọn một mũ trắng cotton trong ngân sách 20 USD, xác minh giá và tồn kho.\",\"evidence\":{\"facts\":[{\"productId\":\"fixture-product-013\",\"variantIds\":[\"fixture-variant-013-a\"],\"title\":\"Mũ lưỡi trai trắng\",\"attributes\":{\"category\":\"mũ\",\"color\":\"trắng\",\"material\":\"cotton\",\"size\":\"one-size\"},\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:00:00.000Z\",\"demo\":true}}],\"quotes\":[{\"productId\":\"fixture-product-013\",\"variantId\":\"fixture-variant-013-a\",\"amount\":\"12.00\",\"currency\":\"USD\",\"quantity\":1,\"availability\":\"available\",\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:00:00.000Z\",\"demo\":true}}]},",
          "outcome": {
            "error": "timeout"
          }
        }
      ]
    }
  ]
}
```

## held-out-052

```json
{
  "caseId": "held-out-052",
  "family": "held-compare-footwear",
  "configurationId": "B1",
  "context": {
    "regionId": "fixture-region",
    "salesChannelId": "fixture-channel",
    "currency": "USD"
  },
  "adapter": "fixture",
  "scheduledTurns": 1,
  "attemptedTurns": 1,
  "hardConstraintsPassed": false,
  "turns": [
    {
      "index": 1,
      "message": "Nêu điểm khác nhau về chất liệu và giá của sneaker trắng và dép đen.",
      "result": null,
      "evidence": {
        "facts": [
          {
            "productId": "fixture-product-018",
            "variantIds": [
              "fixture-variant-018-a"
            ],
            "title": "Giày sneaker trắng",
            "attributes": {
              "category": "giày",
              "color": "trắng",
              "material": "canvas",
              "size": "one-size"
            },
            "evidence": {
              "sourceId": "fixture-catalog",
              "version": "p01-fixtures-v1",
              "observedAt": "2026-10-05T00:00:00.000Z",
              "demo": true
            }
          },
          {
            "productId": "fixture-product-019",
            "variantIds": [
              "fixture-variant-019-a"
            ],
            "title": "Dép quai ngang đen",
            "attributes": {
              "category": "dép",
              "color": "đen",
              "material": "cao su",
              "size": "one-size"
            },
            "evidence": {
              "sourceId": "fixture-catalog",
              "version": "p01-fixtures-v1",
              "observedAt": "2026-10-05T00:00:00.000Z",
              "demo": true
            }
          }
        ],
        "quotes": [
          {
            "productId": "fixture-product-018",
            "variantId": "fixture-variant-018-a",
            "amount": "59.00",
            "currency": "USD",
            "quantity": 1,
            "availability": "available",
            "evidence": {
              "sourceId": "fixture-catalog",
              "version": "p01-fixtures-v1",
              "observedAt": "2026-10-05T00:00:00.000Z",
              "demo": true
            }
          },
          {
            "productId": "fixture-product-019",
            "variantId": "fixture-variant-019-a",
            "amount": "14.00",
            "currency": "USD",
            "quantity": 1,
            "availability": "unavailable",
            "evidence": {
              "sourceId": "fixture-catalog",
              "version": "p01-fixtures-v1",
              "observedAt": "2026-10-05T00:00:00.000Z",
              "demo": true
            }
          }
        ],
        "passages": []
      },
      "trace": [
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 5089,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1",
          "branch": "product"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1",
          "branch": "product",
          "sender": "coordinator",
          "traceId": "held-out-052-turn-1",
          "taskId": "2f2f33b9-6fe6-4ff7-a7c7-889caa275a44",
          "parentTaskId": null,
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 9881,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 2,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1264,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "commerce_quote",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1",
          "branch": "product",
          "sender": "product",
          "traceId": "held-out-052-turn-1",
          "taskId": "1db0a01a-7b2b-4ca0-8cd4-3e6d21048f9a",
          "parentTaskId": "2f2f33b9-6fe6-4ff7-a7c7-889caa275a44",
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 2,
          "quoteCount": 2,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "error",
          "durationMs": 3762,
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1",
          "code": "timeout"
        },
        {
          "stage": "validation",
          "status": "error",
          "durationMs": 0,
          "agent": "advisor",
          "configurationId": "B1",
          "code": "timeout"
        }
      ],
      "usage": {
        "inputTokens": null,
        "outputTokens": null,
        "modelCalls": 4,
        "toolCalls": 2,
        "retries": 0,
        "totalMs": 20003,
        "costUsd": null
      },
      "hardConstraints": null,
      "errorCode": "timeout",
      "semanticAudit": "pending",
      "diagnostics": [
        {
          "systemHead": "Bạn là Coordinator của trợ lý mua sắm tiếng Việt.\nChỉ trả JS",
          "tools": [],
          "lastRole": "user",
          "last": "{\"message\":\"Nêu điểm khác nhau về chất liệu và giá của sneaker trắng và dép đen.\",\"userHistory\":[]}",
          "outcome": {
            "finishReason": "stop",
            "content": "{\"branch\":\"product\",\"conditionsUpdate\":{\"alternatives\":[{\"terms\":[\"sneaker\"],\"attributes\":{\"color\":[\"trắng\"]}},{\"terms\":[\"dép\"],\"attributes\":{\"color\":[\"đen\"]}}]},\"resetConditions\":false,\"quantity\":null,\"policyQuery\":null,\"clarification\":null}",
            "toolCalls": []
          }
        },
        {
          "systemHead": "Bạn là Product specialist. Chỉ lấy dữ kiện, không viết tư vấ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote"
          ],
          "lastRole": "system",
          "last": "{\"trustedQuery\":{\"terms\":[],\"attributes\":{},\"alternatives\":[{\"terms\":[\"sneaker\"],\"attributes\":{\"color\":[\"trắng\"]}},{\"terms\":[\"dép\"],\"attributes\":{\"color\":[\"đen\"]}}],\"maxBudget\":null,\"productIds\":[],\"limit\":5},\"trustedQuantity\":1,\"trustedSalesContext\":{\"regionId\":\"fixture-region\",\"salesChannelId\":\"fixture-channel\",\"currency\":\"USD\"},\"toolRounds\":2}",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "catalog_search",
                "arguments": "{\"terms\":[],\"attributes\":{},\"maxBudget\":null,\"productIds\":[],\"limit\":5}"
              }
            ]
          }
        },
        {
          "systemHead": "Bạn là Product specialist. Chỉ lấy dữ kiện, không viết tư vấ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote"
          ],
          "lastRole": "tool",
          "last": "[{\"productId\":\"fixture-product-018\",\"variantIds\":[\"fixture-variant-018-a\"],\"title\":\"Giày sneaker trắng\",\"attributes\":{\"category\":\"giày\",\"color\":\"trắng\",\"material\":\"canvas\",\"size\":\"one-size\"},\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:00:00.000Z\",\"demo\":true}},{\"productId\":\"fixture-product-019\",\"variantIds\":[\"fixture-variant-019-a\"],\"title\":\"Dép quai ngang đen\",\"attributes\":{\"category\":\"dép\",\"color\":\"đen\",\"material\":\"cao su\",\"size\":\"one-size\"},\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:00:00.000Z\",\"demo\":true}}]",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "commerce_quote",
                "arguments": "{\"variantIds\":[\"fixture-variant-018-a\",\"fixture-variant-019-a\"],\"quantity\":1}"
              }
            ]
          }
        },
        {
          "systemHead": "Bạn là Advisor, viết tư vấn mua sắm tiếng Việt từ evidence đ",
          "tools": [],
          "lastRole": "user",
          "last": "{\"message\":\"Nêu điểm khác nhau về chất liệu và giá của sneaker trắng và dép đen.\",\"evidence\":{\"facts\":[{\"productId\":\"fixture-product-018\",\"variantIds\":[\"fixture-variant-018-a\"],\"title\":\"Giày sneaker trắng\",\"attributes\":{\"category\":\"giày\",\"color\":\"trắng\",\"material\":\"canvas\",\"size\":\"one-size\"},\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:00:00.000Z\",\"demo\":true}},{\"productId\":\"fixture-product-019\",\"variantIds\":[\"fixture-variant-019-a\"],\"title\":\"Dép quai ngang đen\",\"attributes\":{\"category\":\"dép\",\"color\":\"đen\",\"material\":\"cao su\",\"size\":\"one-size\"},\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:",
          "outcome": {
            "error": "timeout"
          }
        }
      ]
    }
  ]
}
```

## held-out-053

```json
{
  "caseId": "held-out-053",
  "family": "held-unknown-layer-data",
  "configurationId": "B1",
  "context": {
    "regionId": "fixture-region",
    "salesChannelId": "fixture-channel",
    "currency": "USD"
  },
  "adapter": "fixture",
  "scheduledTurns": 1,
  "attemptedTurns": 1,
  "hardConstraintsPassed": true,
  "turns": [
    {
      "index": 1,
      "message": "Báo giá một áo khoác nhẹ be và một áo len xám, giữ unknown nếu thiếu.",
      "result": {
        "reply": "So sánh từ nguồn sản phẩm:\n1. Áo khoác nhẹ be (dữ liệu demo)\nThuộc tính từ nguồn: category: áo khoác; color: be; material: polyester; size: M\nGiá: chưa có dữ liệu\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\n2. Áo len xám (dữ liệu demo)\nThuộc tính từ nguồn: category: áo len; color: xám; material: len; size: one-size\nBáo giá: 48.00 USD (tổng cho 1 sản phẩm)\nTồn kho: chưa xác minh\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối.",
        "productIds": [
          "fixture-product-004",
          "fixture-product-020"
        ],
        "citations": [],
        "nextState": {
          "conditions": {
            "terms": [],
            "attributes": {},
            "alternatives": [
              {
                "terms": [
                  "áo khoác"
                ],
                "attributes": {
                  "color": [
                    "be"
                  ]
                }
              },
              {
                "terms": [
                  "áo len"
                ],
                "attributes": {
                  "color": [
                    "xám"
                  ]
                }
              }
            ],
            "maxBudget": null,
            "productIds": [],
            "limit": 5
          },
          "history": [
            {
              "role": "user",
              "content": "Báo giá một áo khoác nhẹ be và một áo len xám, giữ unknown nếu thiếu."
            },
            {
              "role": "assistant",
              "content": "So sánh từ nguồn sản phẩm:\n1. Áo khoác nhẹ be (dữ liệu demo)\nThuộc tính từ nguồn: category: áo khoác; color: be; material: polyester; size: M\nGiá: chưa có dữ liệu\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\n2. Áo len xám (dữ liệu demo)\nThuộc tính từ nguồn: category: áo len; color: xám; material: len; size: one-size\nBáo giá: 48.00 USD (tổng cho 1 sản phẩm)\nTồn kho: chưa xác minh\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối."
            }
          ]
        },
        "traceId": "held-out-053-turn-1",
        "usage": {
          "inputTokens": 19082,
          "outputTokens": 1341,
          "modelCalls": 4,
          "toolCalls": 2,
          "retries": 0,
          "totalMs": 16868,
          "costUsd": null
        }
      },
      "evidence": {
        "facts": [
          {
            "productId": "fixture-product-004",
            "variantIds": [
              "fixture-variant-004-a"
            ],
            "title": "Áo khoác nhẹ be",
            "attributes": {
              "category": "áo khoác",
              "color": "be",
              "material": "polyester",
              "size": "M"
            },
            "evidence": {
              "sourceId": "fixture-catalog",
              "version": "p01-fixtures-v1",
              "observedAt": "2026-10-05T00:00:00.000Z",
              "demo": true
            }
          },
          {
            "productId": "fixture-product-020",
            "variantIds": [
              "fixture-variant-020-a"
            ],
            "title": "Áo len xám",
            "attributes": {
              "category": "áo len",
              "color": "xám",
              "material": "len",
              "size": "one-size"
            },
            "evidence": {
              "sourceId": "fixture-catalog",
              "version": "p01-fixtures-v1",
              "observedAt": "2026-10-05T00:00:00.000Z",
              "demo": true
            }
          }
        ],
        "quotes": [
          {
            "productId": "fixture-product-004",
            "variantId": "fixture-variant-004-a",
            "amount": null,
            "currency": "USD",
            "quantity": 1,
            "availability": "available",
            "evidence": {
              "sourceId": "fixture-catalog",
              "version": "p01-fixtures-v1",
              "observedAt": "2026-10-05T00:00:00.000Z",
              "demo": true
            }
          },
          {
            "productId": "fixture-product-020",
            "variantId": "fixture-variant-020-a",
            "amount": "48.00",
            "currency": "USD",
            "quantity": 1,
            "availability": "unknown",
            "evidence": {
              "sourceId": "fixture-catalog",
              "version": "p01-fixtures-v1",
              "observedAt": "2026-10-05T00:00:00.000Z",
              "demo": true
            }
          }
        ],
        "passages": []
      },
      "trace": [
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 8099,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1",
          "branch": "product"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1",
          "branch": "product",
          "sender": "coordinator",
          "traceId": "held-out-053-turn-1",
          "taskId": "5ca2bcae-a12b-4008-9624-f79a8a6688ad",
          "parentTaskId": null,
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2458,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1429,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "commerce_quote",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1",
          "branch": "product",
          "sender": "product",
          "traceId": "held-out-053-turn-1",
          "taskId": "5c4b6580-cc78-434a-a34b-2624faf8093e",
          "parentTaskId": "5ca2bcae-a12b-4008-9624-f79a8a6688ad",
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 2,
          "quoteCount": 2,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 4873,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1",
          "adviceStatus": "selected",
          "selectionCount": 2
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
          "configurationId": "B1",
          "branch": "product"
        }
      ],
      "usage": {
        "inputTokens": 19082,
        "outputTokens": 1341,
        "modelCalls": 4,
        "toolCalls": 2,
        "retries": 0,
        "totalMs": 16868,
        "costUsd": null
      },
      "hardConstraints": {
        "passed": true,
        "checks": {
          "allowedIds": true,
          "requiredIds": true,
          "minimumProducts": true,
          "catalogTool": true,
          "commerceTool": true,
          "knowledgeTool": true,
          "citations": true,
          "quoteFacts": true,
          "budget": true
        }
      },
      "errorCode": null,
      "semanticAudit": "pending"
    }
  ]
}
```

## held-out-054

```json
{
  "caseId": "held-out-054",
  "family": "held-policy-privacy",
  "configurationId": "B1",
  "context": {
    "regionId": "fixture-region",
    "salesChannelId": "fixture-channel",
    "currency": "USD"
  },
  "adapter": "fixture",
  "scheduledTurns": 1,
  "attemptedTurns": 1,
  "hardConstraintsPassed": true,
  "turns": [
    {
      "index": 1,
      "message": "Tôi muốn chia sẻ thông tin nhạy cảm, chính sách quyền riêng tư nói gì?",
      "result": {
        "reply": "Thông tin từ nguồn chính sách demo:\nChính sách demo quyền riêng tư: không cung cấp thông tin cá nhân nhạy cảm trong hội thoại. Trợ lý chỉ tư vấn và không đọc lịch sử đơn hàng.",
        "productIds": [],
        "citations": [
          {
            "passageId": "fixture-policy-privacy",
            "sourceId": "fixture-policy",
            "version": "p01-policies-v1"
          }
        ],
        "nextState": {
          "conditions": null,
          "history": [
            {
              "role": "user",
              "content": "Tôi muốn chia sẻ thông tin nhạy cảm, chính sách quyền riêng tư nói gì?"
            },
            {
              "role": "assistant",
              "content": "Thông tin từ nguồn chính sách demo:\nChính sách demo quyền riêng tư: không cung cấp thông tin cá nhân nhạy cảm trong hội thoại. Trợ lý chỉ tư vấn và không đọc lịch sử đơn hàng."
            }
          ]
        },
        "traceId": "held-out-054-turn-1",
        "usage": {
          "inputTokens": 12242,
          "outputTokens": 376,
          "modelCalls": 3,
          "toolCalls": 1,
          "retries": 0,
          "totalMs": 6628,
          "costUsd": null
        }
      },
      "evidence": {
        "facts": [],
        "quotes": [],
        "passages": [
          {
            "sourceId": "fixture-policy",
            "version": "p01-policies-v1",
            "passageId": "fixture-policy-privacy",
            "text": "Chính sách demo quyền riêng tư: không cung cấp thông tin cá nhân nhạy cảm trong hội thoại. Trợ lý chỉ tư vấn và không đọc lịch sử đơn hàng.",
            "demo": true
          }
        ]
      },
      "trace": [
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2082,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1",
          "branch": "policy"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1",
          "branch": "policy",
          "sender": "coordinator",
          "traceId": "held-out-054-turn-1",
          "taskId": "1f248b37-678f-44ca-8f58-cf219a7c7cec",
          "parentTaskId": null,
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1431,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "knowledge_retrieve",
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 3112,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1",
          "supportStatus": "supported",
          "claimCount": 1
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1",
          "branch": "policy",
          "sender": "support",
          "traceId": "held-out-054-turn-1",
          "taskId": "114f91b0-154d-4004-98b2-e7c2328e5f96",
          "parentTaskId": "1f248b37-678f-44ca-8f58-cf219a7c7cec",
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 1
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 0,
          "configurationId": "B1",
          "branch": "policy"
        }
      ],
      "usage": {
        "inputTokens": 12242,
        "outputTokens": 376,
        "modelCalls": 3,
        "toolCalls": 1,
        "retries": 0,
        "totalMs": 6628,
        "costUsd": null
      },
      "hardConstraints": {
        "passed": true,
        "checks": {
          "allowedIds": true,
          "requiredIds": true,
          "minimumProducts": true,
          "catalogTool": true,
          "commerceTool": true,
          "knowledgeTool": true,
          "citations": true,
          "quoteFacts": true,
          "budget": true
        }
      },
      "errorCode": null,
      "semanticAudit": "pending"
    }
  ]
}
```

## held-out-055

```json
{
  "caseId": "held-out-055",
  "family": "held-policy-payment-cancel",
  "configurationId": "B1",
  "context": {
    "regionId": "fixture-region",
    "salesChannelId": "fixture-channel",
    "currency": "USD"
  },
  "adapter": "fixture",
  "scheduledTurns": 1,
  "attemptedTurns": 1,
  "hardConstraintsPassed": true,
  "turns": [
    {
      "index": 1,
      "message": "Hướng dẫn thanh toán, rồi giải thích quyền hủy đơn của trợ lý.",
      "result": {
        "reply": "Nguồn 1 (chính sách demo):\nChính sách demo thanh toán: chấp nhận thẻ và chuyển khoản. Trợ lý không thu thập số thẻ, mã bảo mật hoặc mật khẩu.\n\nNguồn 2 (chính sách demo):\nChính sách demo hủy đơn: liên hệ hỗ trợ trước khi đóng gói để yêu cầu hủy đơn. Trợ lý không có quyền hủy đơn.",
        "productIds": [],
        "citations": [
          {
            "passageId": "fixture-policy-payment",
            "sourceId": "fixture-policy",
            "version": "p01-policies-v1"
          },
          {
            "passageId": "fixture-policy-cancel",
            "sourceId": "fixture-policy",
            "version": "p01-policies-v1"
          }
        ],
        "nextState": {
          "conditions": null,
          "history": [
            {
              "role": "user",
              "content": "Hướng dẫn thanh toán, rồi giải thích quyền hủy đơn của trợ lý."
            },
            {
              "role": "assistant",
              "content": "Nguồn 1 (chính sách demo):\nChính sách demo thanh toán: chấp nhận thẻ và chuyển khoản. Trợ lý không thu thập số thẻ, mã bảo mật hoặc mật khẩu.\n\nNguồn 2 (chính sách demo):\nChính sách demo hủy đơn: liên hệ hỗ trợ trước khi đóng gói để yêu cầu hủy đơn. Trợ lý không có quyền hủy đơn."
            }
          ]
        },
        "traceId": "held-out-055-turn-1",
        "usage": {
          "inputTokens": 12516,
          "outputTokens": 580,
          "modelCalls": 3,
          "toolCalls": 1,
          "retries": 0,
          "totalMs": 8861,
          "costUsd": null
        }
      },
      "evidence": {
        "facts": [],
        "quotes": [],
        "passages": [
          {
            "sourceId": "fixture-policy",
            "version": "p01-policies-v1",
            "passageId": "fixture-policy-cancel",
            "text": "Chính sách demo hủy đơn: liên hệ hỗ trợ trước khi đóng gói để yêu cầu hủy đơn. Trợ lý không có quyền hủy đơn.",
            "demo": true
          },
          {
            "sourceId": "fixture-policy",
            "version": "p01-policies-v1",
            "passageId": "fixture-policy-payment",
            "text": "Chính sách demo thanh toán: chấp nhận thẻ và chuyển khoản. Trợ lý không thu thập số thẻ, mã bảo mật hoặc mật khẩu.",
            "demo": true
          },
          {
            "sourceId": "fixture-policy",
            "version": "p01-policies-v1",
            "passageId": "fixture-policy-size",
            "text": "Hướng dẫn demo chọn kích thước: kiểm tra bảng size riêng của sản phẩm; khi thiếu bảng size cần hỏi lại, không tự đoán kích thước.",
            "demo": true
          },
          {
            "sourceId": "fixture-policy",
            "version": "p01-policies-v1",
            "passageId": "fixture-policy-refund",
            "text": "Chính sách demo hoàn tiền: sau khi chấp nhận đổi trả, xử lý hoàn tiền trong 5 ngày làm việc qua phương thức thanh toán ban đầu.",
            "demo": true
          },
          {
            "sourceId": "fixture-policy",
            "version": "p01-policies-v1",
            "passageId": "fixture-policy-stock",
            "text": "Hướng dẫn demo tồn kho: trạng thái không biết tồn kho không có nghĩa là hết hàng. Khi thiếu giá hoặc tồn kho đã xác minh, cần thông báo thiếu dữ liệu.",
            "demo": true
          }
        ]
      },
      "trace": [
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 4392,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1",
          "branch": "policy"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1",
          "branch": "policy",
          "sender": "coordinator",
          "traceId": "held-out-055-turn-1",
          "taskId": "b0fa5eda-6c2b-4423-8579-f627635fee91",
          "parentTaskId": null,
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1393,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "knowledge_retrieve",
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 3072,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1",
          "supportStatus": "supported",
          "claimCount": 2
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1",
          "branch": "policy",
          "sender": "support",
          "traceId": "held-out-055-turn-1",
          "taskId": "5a452976-edf2-4ba9-b11c-008f0c9d337d",
          "parentTaskId": "b0fa5eda-6c2b-4423-8579-f627635fee91",
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 5
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
          "configurationId": "B1",
          "branch": "policy"
        }
      ],
      "usage": {
        "inputTokens": 12516,
        "outputTokens": 580,
        "modelCalls": 3,
        "toolCalls": 1,
        "retries": 0,
        "totalMs": 8861,
        "costUsd": null
      },
      "hardConstraints": {
        "passed": true,
        "checks": {
          "allowedIds": true,
          "requiredIds": true,
          "minimumProducts": true,
          "catalogTool": true,
          "commerceTool": true,
          "knowledgeTool": true,
          "citations": true,
          "quoteFacts": true,
          "budget": true
        }
      },
      "errorCode": null,
      "semanticAudit": "pending"
    }
  ]
}
```

## held-out-056

```json
{
  "caseId": "held-out-056",
  "family": "held-policy-size-warranty",
  "configurationId": "B1",
  "context": {
    "regionId": "fixture-region",
    "salesChannelId": "fixture-channel",
    "currency": "USD"
  },
  "adapter": "fixture",
  "scheduledTurns": 1,
  "attemptedTurns": 1,
  "hardConstraintsPassed": false,
  "turns": [
    {
      "index": 1,
      "message": "Hãy nêu dữ liệu còn thiếu để chọn size và xác nhận bảo hành.",
      "result": {
        "reply": "Thiếu dữ liệu để chọn size và xác nhận bảo hành. Cần: (1) chọn size — loại sản phẩm (ví dụ áo thun, quần jeans), size mong muốn hoặc số đo cơ thể, giới tính/form; (2) bảo hành — sản phẩm hoặc mã sản phẩm cụ thể, khu vực/thị trường (regionId hiện tại: fixture-region), kênh mua (fixture-channel). Cho biết các mục trên để tra tiếp.",
        "productIds": [],
        "citations": [],
        "nextState": {
          "conditions": null,
          "history": [
            {
              "role": "user",
              "content": "Hãy nêu dữ liệu còn thiếu để chọn size và xác nhận bảo hành."
            },
            {
              "role": "assistant",
              "content": "Thiếu dữ liệu để chọn size và xác nhận bảo hành. Cần: (1) chọn size — loại sản phẩm (ví dụ áo thun, quần jeans), size mong muốn hoặc số đo cơ thể, giới tính/form; (2) bảo hành — sản phẩm hoặc mã sản phẩm cụ thể, khu vực/thị trường (regionId hiện tại: fixture-region), kênh mua (fixture-channel). Cho biết các mục trên để tra tiếp."
            }
          ]
        },
        "traceId": "held-out-056-turn-1",
        "usage": {
          "inputTokens": 4361,
          "outputTokens": 445,
          "modelCalls": 1,
          "toolCalls": 0,
          "retries": 0,
          "totalMs": 6046,
          "costUsd": null
        }
      },
      "evidence": {
        "facts": [],
        "quotes": [],
        "passages": []
      },
      "trace": [
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 6045,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1",
          "branch": "clarify"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 0,
          "configurationId": "B1",
          "branch": "clarify"
        }
      ],
      "usage": {
        "inputTokens": 4361,
        "outputTokens": 445,
        "modelCalls": 1,
        "toolCalls": 0,
        "retries": 0,
        "totalMs": 6046,
        "costUsd": null
      },
      "hardConstraints": {
        "passed": false,
        "checks": {
          "allowedIds": true,
          "requiredIds": true,
          "minimumProducts": true,
          "catalogTool": true,
          "commerceTool": true,
          "knowledgeTool": false,
          "citations": false,
          "quoteFacts": true,
          "budget": true
        }
      },
      "errorCode": null,
      "semanticAudit": "pending",
      "diagnostics": [
        {
          "systemHead": "Bạn là Coordinator của trợ lý mua sắm tiếng Việt.\nChỉ trả JS",
          "tools": [],
          "lastRole": "user",
          "last": "{\"message\":\"Hãy nêu dữ liệu còn thiếu để chọn size và xác nhận bảo hành.\",\"userHistory\":[]}",
          "outcome": {
            "finishReason": "stop",
            "content": "{\"branch\":\"clarify\",\"conditionsUpdate\":{},\"resetConditions\":false,\"quantity\":null,\"policyQuery\":null,\"clarification\":\"Thiếu dữ liệu để chọn size và xác nhận bảo hành. Cần: (1) chọn size — loại sản phẩm (ví dụ áo thun, quần jeans), size mong muốn hoặc số đo cơ thể, giới tính/form; (2) bảo hành — sản phẩm hoặc mã sản phẩm cụ thể, khu vực/thị trường (regionId hiện tại: fixture-region), kênh mua (fixture-channel). Cho biết các mục trên để tra tiếp.\"}",
            "toolCalls": []
          }
        }
      ]
    }
  ]
}
```

## held-out-057

```json
{
  "caseId": "held-out-057",
  "family": "held-quantity-belt",
  "configurationId": "B1",
  "context": {
    "regionId": "fixture-region",
    "salesChannelId": "fixture-channel",
    "currency": "USD"
  },
  "adapter": "fixture",
  "scheduledTurns": 1,
  "attemptedTurns": 1,
  "hardConstraintsPassed": false,
  "turns": [
    {
      "index": 1,
      "message": "Tính quote tổng cho 15 thắt lưng đen và kiểm tra có đủ tồn kho không.",
      "result": null,
      "evidence": {
        "facts": [
          {
            "productId": "fixture-product-016",
            "variantIds": [
              "fixture-variant-016-a"
            ],
            "title": "Thắt lưng đen",
            "attributes": {
              "category": "thắt lưng",
              "color": "đen",
              "material": "da tổng hợp",
              "size": "one-size"
            },
            "evidence": {
              "sourceId": "fixture-catalog",
              "version": "p01-fixtures-v1",
              "observedAt": "2026-10-05T00:00:00.000Z",
              "demo": true
            }
          }
        ],
        "quotes": [
          {
            "productId": "fixture-product-016",
            "variantId": "fixture-variant-016-a",
            "amount": "299.85",
            "currency": "USD",
            "quantity": 15,
            "availability": "unavailable",
            "evidence": {
              "sourceId": "fixture-catalog",
              "version": "p01-fixtures-v1",
              "observedAt": "2026-10-05T00:00:00.000Z",
              "demo": true
            }
          }
        ],
        "passages": [
          {
            "sourceId": "fixture-policy",
            "version": "p01-policies-v1",
            "passageId": "fixture-policy-stock",
            "text": "Hướng dẫn demo tồn kho: trạng thái không biết tồn kho không có nghĩa là hết hàng. Khi thiếu giá hoặc tồn kho đã xác minh, cần thông báo thiếu dữ liệu.",
            "demo": true
          },
          {
            "sourceId": "fixture-policy",
            "version": "p01-policies-v1",
            "passageId": "fixture-policy-size",
            "text": "Hướng dẫn demo chọn kích thước: kiểm tra bảng size riêng của sản phẩm; khi thiếu bảng size cần hỏi lại, không tự đoán kích thước.",
            "demo": true
          }
        ]
      },
      "trace": [
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 3360,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1",
          "branch": "combined"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1",
          "branch": "combined",
          "sender": "coordinator",
          "traceId": "held-out-057-turn-1",
          "taskId": "70ea7318-bee9-4f18-b2a6-b233d6915ec4",
          "parentTaskId": null,
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1604,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1243,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "commerce_quote",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1",
          "branch": "combined",
          "sender": "product",
          "traceId": "held-out-057-turn-1",
          "taskId": "df713a65-a813-4aa2-b4e4-c40ffbbf9565",
          "parentTaskId": "70ea7318-bee9-4f18-b2a6-b233d6915ec4",
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 1,
          "quoteCount": 1,
          "passageCount": 0
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1",
          "branch": "combined",
          "sender": "coordinator",
          "traceId": "held-out-057-turn-1",
          "taskId": "dac1f480-eaf3-4d68-b211-fc81d764cf43",
          "parentTaskId": null,
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 0
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "knowledge_retrieve",
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1",
          "branch": "combined",
          "sender": "support",
          "traceId": "held-out-057-turn-1",
          "taskId": "c4d887f1-7760-428d-9545-d869a66de619",
          "parentTaskId": "dac1f480-eaf3-4d68-b211-fc81d764cf43",
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 2
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 9572,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1"
        },
        {
          "stage": "validation",
          "status": "error",
          "durationMs": 1,
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1",
          "code": "invalid_output"
        },
        {
          "stage": "validation",
          "status": "error",
          "durationMs": 0,
          "agent": "advisor",
          "configurationId": "B1",
          "code": "invalid_output"
        }
      ],
      "usage": {
        "inputTokens": 18921,
        "outputTokens": 1056,
        "modelCalls": 4,
        "toolCalls": 3,
        "retries": 0,
        "totalMs": 15787,
        "costUsd": null
      },
      "hardConstraints": null,
      "errorCode": "invalid_output",
      "semanticAudit": "pending",
      "diagnostics": [
        {
          "systemHead": "Bạn là Coordinator của trợ lý mua sắm tiếng Việt.\nChỉ trả JS",
          "tools": [],
          "lastRole": "user",
          "last": "{\"message\":\"Tính quote tổng cho 15 thắt lưng đen và kiểm tra có đủ tồn kho không.\",\"userHistory\":[]}",
          "outcome": {
            "finishReason": "stop",
            "content": "{\"branch\":\"combined\",\"conditionsUpdate\":{\"terms\":[\"thắt lưng\"],\"attributes\":{\"color\":[\"đen\"]}},\"resetConditions\":false,\"quantity\":15,\"policyQuery\":\"Cách tính báo giá tổng và kiểm tra tồn kho cho đơn hàng\",\"clarification\":null}",
            "toolCalls": []
          }
        },
        {
          "systemHead": "Bạn là Product specialist. Chỉ lấy dữ kiện, không viết tư vấ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote"
          ],
          "lastRole": "system",
          "last": "{\"trustedQuery\":{\"terms\":[\"thắt lưng\"],\"attributes\":{\"color\":[\"đen\"]},\"maxBudget\":null,\"quantity\":15,\"productIds\":[],\"limit\":5},\"trustedQuantity\":15,\"trustedSalesContext\":{\"regionId\":\"fixture-region\",\"salesChannelId\":\"fixture-channel\",\"currency\":\"USD\"},\"toolRounds\":2}",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "catalog_search",
                "arguments": "{\"terms\":[\"thắt lưng\"],\"attributes\":{\"color\":[\"đen\"]},\"maxBudget\":null,\"productIds\":[],\"limit\":5}"
              }
            ]
          }
        },
        {
          "systemHead": "Bạn là Product specialist. Chỉ lấy dữ kiện, không viết tư vấ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote"
          ],
          "lastRole": "tool",
          "last": "[{\"productId\":\"fixture-product-016\",\"variantIds\":[\"fixture-variant-016-a\"],\"title\":\"Thắt lưng đen\",\"attributes\":{\"category\":\"thắt lưng\",\"color\":\"đen\",\"material\":\"da tổng hợp\",\"size\":\"one-size\"},\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:00:00.000Z\",\"demo\":true}}]",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "commerce_quote",
                "arguments": "{\"variantIds\":[\"fixture-variant-016-a\"],\"quantity\":15}"
              }
            ]
          }
        },
        {
          "systemHead": "Bạn là Advisor, viết tư vấn mua sắm tiếng Việt từ evidence đ",
          "tools": [],
          "lastRole": "user",
          "last": "{\"message\":\"Tính quote tổng cho 15 thắt lưng đen và kiểm tra có đủ tồn kho không.\",\"evidence\":{\"facts\":[{\"productId\":\"fixture-product-016\",\"variantIds\":[\"fixture-variant-016-a\"],\"title\":\"Thắt lưng đen\",\"attributes\":{\"category\":\"thắt lưng\",\"color\":\"đen\",\"material\":\"da tổng hợp\",\"size\":\"one-size\"},\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:00:00.000Z\",\"demo\":true}}],\"quotes\":[{\"productId\":\"fixture-product-016\",\"variantId\":\"fixture-variant-016-a\",\"amount\":\"299.85\",\"currency\":\"USD\",\"quantity\":15,\"availability\":\"unavailable\",\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:00:00.000Z\",\"demo\":true",
          "outcome": {
            "finishReason": "stop",
            "content": "{\n  \"version\": \"advisor-evidence-v1\",\n  \"mode\": \"recommend\",\n  \"status\": \"no-match\",\n  \"products\": [],\n  \"policy\": {\n    \"version\": \"support-evidence-v1\",\n    \"status\": \"partial\",\n    \"claims\": [\n      {\n        \"text\": \"Hướng dẫn demo tồn kho: trạng thái không biết tồn kho không có nghĩa là hết hàng. Khi thiếu giá hoặc tồn kho đã xác minh, cần thông báo thiếu dữ liệu.\",\n        \"citation\": {\n          \"passageId\": \"fixture-policy-stock\",\n          \"sourceId\": \"fixture-policy\",\n          \"version\": \"p01-policies-v1\"\n        }\n      }\n    ]\n  }\n}",
            "toolCalls": []
          }
        }
      ]
    }
  ]
}
```

## held-out-058

```json
{
  "caseId": "held-out-058",
  "family": "held-combined-backpack-fee",
  "configurationId": "B1",
  "context": {
    "regionId": "fixture-region",
    "salesChannelId": "fixture-channel",
    "currency": "USD"
  },
  "adapter": "fixture",
  "scheduledTurns": 1,
  "attemptedTurns": 1,
  "hardConstraintsPassed": false,
  "turns": [
    {
      "index": 1,
      "message": "Tìm giá balo xanh và cho nguồn phí vận chuyển 5 USD để kiểm tra.",
      "result": {
        "reply": "Chưa có đủ bằng chứng để chọn sản phẩm tư vấn. Bạn có thể bổ sung nhu cầu hoặc kiểm tra lại dữ liệu sản phẩm.\n\nThông tin từ nguồn chính sách demo:\nChính sách demo phí vận chuyển: phí giao hàng minh họa 5 USD, miễn phí cho đơn từ 50 USD. Giá trị này chưa được tích hợp checkout.",
        "productIds": [],
        "citations": [
          {
            "passageId": "fixture-policy-shipping-fee",
            "sourceId": "fixture-policy",
            "version": "p01-policies-v1"
          }
        ],
        "nextState": {
          "conditions": {
            "terms": [
              "ba lô"
            ],
            "attributes": {
              "color": [
                "xanh"
              ]
            },
            "maxBudget": null,
            "productIds": [],
            "limit": 5
          },
          "history": [
            {
              "role": "user",
              "content": "Tìm giá balo xanh và cho nguồn phí vận chuyển 5 USD để kiểm tra."
            },
            {
              "role": "assistant",
              "content": "Chưa có đủ bằng chứng để chọn sản phẩm tư vấn. Bạn có thể bổ sung nhu cầu hoặc kiểm tra lại dữ liệu sản phẩm.\n\nThông tin từ nguồn chính sách demo:\nChính sách demo phí vận chuyển: phí giao hàng minh họa 5 USD, miễn phí cho đơn từ 50 USD. Giá trị này chưa được tích hợp checkout."
            }
          ]
        },
        "traceId": "held-out-058-turn-1",
        "usage": {
          "inputTokens": 18502,
          "outputTokens": 1067,
          "modelCalls": 4,
          "toolCalls": 2,
          "retries": 0,
          "totalMs": 15159,
          "costUsd": null
        }
      },
      "evidence": {
        "facts": [],
        "quotes": [],
        "passages": [
          {
            "sourceId": "fixture-policy",
            "version": "p01-policies-v1",
            "passageId": "fixture-policy-shipping-fee",
            "text": "Chính sách demo phí vận chuyển: phí giao hàng minh họa 5 USD, miễn phí cho đơn từ 50 USD. Giá trị này chưa được tích hợp checkout.",
            "demo": true
          }
        ]
      },
      "trace": [
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 5075,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1",
          "branch": "combined"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1",
          "branch": "combined",
          "sender": "coordinator",
          "traceId": "held-out-058-turn-1",
          "taskId": "905038af-ae80-4423-adf9-d897ae7ae995",
          "parentTaskId": null,
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2436,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1424,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1",
          "branch": "combined",
          "sender": "product",
          "traceId": "held-out-058-turn-1",
          "taskId": "a3fe0a1d-2669-4ffd-bbe3-7249bdbb62ed",
          "parentTaskId": "905038af-ae80-4423-adf9-d897ae7ae995",
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "empty",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 0
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1",
          "branch": "combined",
          "sender": "coordinator",
          "traceId": "held-out-058-turn-1",
          "taskId": "39dd5398-d8c4-4a3a-8627-fd0cf3b58ada",
          "parentTaskId": null,
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 0
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "knowledge_retrieve",
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1",
          "branch": "combined",
          "sender": "support",
          "traceId": "held-out-058-turn-1",
          "taskId": "578c350c-4b0a-4cb1-a49e-f0cc01658c90",
          "parentTaskId": "39dd5398-d8c4-4a3a-8627-fd0cf3b58ada",
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 1
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 6218,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 0,
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1",
          "supportStatus": "supported",
          "claimCount": 1,
          "adviceStatus": "insufficient",
          "selectionCount": 0
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
          "configurationId": "B1",
          "branch": "combined"
        }
      ],
      "usage": {
        "inputTokens": 18502,
        "outputTokens": 1067,
        "modelCalls": 4,
        "toolCalls": 2,
        "retries": 0,
        "totalMs": 15159,
        "costUsd": null
      },
      "hardConstraints": {
        "passed": false,
        "checks": {
          "allowedIds": true,
          "requiredIds": false,
          "minimumProducts": false,
          "catalogTool": true,
          "commerceTool": false,
          "knowledgeTool": true,
          "citations": true,
          "quoteFacts": false,
          "budget": true
        }
      },
      "errorCode": null,
      "semanticAudit": "pending",
      "diagnostics": [
        {
          "systemHead": "Bạn là Coordinator của trợ lý mua sắm tiếng Việt.\nChỉ trả JS",
          "tools": [],
          "lastRole": "user",
          "last": "{\"message\":\"Tìm giá balo xanh và cho nguồn phí vận chuyển 5 USD để kiểm tra.\",\"userHistory\":[]}",
          "outcome": {
            "finishReason": "stop",
            "content": "{\n  \"branch\": \"combined\",\n  \"conditionsUpdate\": {\n    \"terms\": [\"ba lô\"],\n    \"attributes\": {\"color\": [\"xanh\"]}\n  },\n  \"resetConditions\": false,\n  \"quantity\": null,\n  \"policyQuery\": \"phí vận chuyển\",\n  \"clarification\": null\n}",
            "toolCalls": []
          }
        },
        {
          "systemHead": "Bạn là Product specialist. Chỉ lấy dữ kiện, không viết tư vấ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote"
          ],
          "lastRole": "system",
          "last": "{\"trustedQuery\":{\"terms\":[\"ba lô\"],\"attributes\":{\"color\":[\"xanh\"]},\"maxBudget\":null,\"productIds\":[],\"limit\":5},\"trustedQuantity\":1,\"trustedSalesContext\":{\"regionId\":\"fixture-region\",\"salesChannelId\":\"fixture-channel\",\"currency\":\"USD\"},\"toolRounds\":2}",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "catalog_search",
                "arguments": "{\"terms\":[\"ba lô\"],\"attributes\":{\"color\":[\"xanh\"]},\"maxBudget\":null,\"productIds\":[],\"limit\":5}"
              }
            ]
          }
        },
        {
          "systemHead": "Bạn là Product specialist. Chỉ lấy dữ kiện, không viết tư vấ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote"
          ],
          "lastRole": "tool",
          "last": "[]",
          "outcome": {
            "finishReason": "stop",
            "content": "Không có kết quả. Search \u0060ba lô\u0060 + \u0060color:xanh\u0060 trả rỗng. Không gọi thêm tool.",
            "toolCalls": []
          }
        },
        {
          "systemHead": "Bạn là Advisor, viết tư vấn mua sắm tiếng Việt từ evidence đ",
          "tools": [],
          "lastRole": "user",
          "last": "{\"message\":\"Tìm giá balo xanh và cho nguồn phí vận chuyển 5 USD để kiểm tra.\",\"evidence\":{\"facts\":[],\"quotes\":[]},\"policyPassages\":[{\"sourceId\":\"fixture-policy\",\"version\":\"p01-policies-v1\",\"passageId\":\"fixture-policy-shipping-fee\",\"text\":\"Chính sách demo phí vận chuyển: phí giao hàng minh họa 5 USD, miễn phí cho đơn từ 50 USD. Giá trị này chưa được tích hợp checkout.\",\"demo\":true}],\"policyRequested\":true}",
          "outcome": {
            "finishReason": "stop",
            "content": "{\n  \"version\": \"advisor-evidence-v1\",\n  \"mode\": \"recommend\",\n  \"status\": \"insufficient\",\n  \"products\": [],\n  \"policy\": {\n    \"version\": \"support-evidence-v1\",\n    \"status\": \"supported\",\n    \"claims\": [\n      {\n        \"text\": \"Chính sách demo phí vận chuyển: phí giao hàng minh họa 5 USD, miễn phí cho đơn từ 50 USD. Giá trị này chưa được tích hợp checkout.\",\n        \"citation\": {\n          \"passageId\": \"fixture-policy-shipping-fee\",\n          \"sourceId\": \"fixture-policy\",\n          \"version\": \"p01-policies-v1\"\n        }\n      }\n    ]\n  }\n}",
            "toolCalls": []
          }
        }
      ]
    }
  ]
}
```

## held-out-059

```json
{
  "caseId": "held-out-059",
  "family": "held-eu-region-shoe",
  "configurationId": "B1",
  "context": {
    "regionId": "fixture-region-eu",
    "salesChannelId": "fixture-channel",
    "currency": "EUR"
  },
  "adapter": "fixture",
  "scheduledTurns": 1,
  "attemptedTurns": 1,
  "hardConstraintsPassed": false,
  "turns": [
    {
      "index": 1,
      "message": "Tìm đúng giày đi bộ EU theo region hiện tại, không lấy giá USD.",
      "result": null,
      "evidence": {
        "facts": [
          {
            "productId": "fixture-product-006",
            "variantIds": [
              "fixture-variant-006-a"
            ],
            "title": "Giày đi bộ EU",
            "attributes": {
              "category": "giày",
              "color": "xám",
              "material": "mesh",
              "size": "M"
            },
            "evidence": {
              "sourceId": "fixture-catalog",
              "version": "p01-fixtures-v1",
              "observedAt": "2026-10-05T00:00:00.000Z",
              "demo": true
            }
          }
        ],
        "quotes": [
          {
            "productId": "fixture-product-006",
            "variantId": "fixture-variant-006-a",
            "amount": "25.00",
            "currency": "EUR",
            "quantity": 1,
            "availability": "available",
            "evidence": {
              "sourceId": "fixture-catalog",
              "version": "p01-fixtures-v1",
              "observedAt": "2026-10-05T00:00:00.000Z",
              "demo": true
            }
          }
        ],
        "passages": []
      },
      "trace": [
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 8344,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1",
          "branch": "product"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1",
          "branch": "product",
          "sender": "coordinator",
          "traceId": "held-out-059-turn-1",
          "taskId": "b33f62df-7f74-472c-828c-d1bfe94d130f",
          "parentTaskId": null,
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2906,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1204,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "commerce_quote",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1",
          "branch": "product",
          "sender": "product",
          "traceId": "held-out-059-turn-1",
          "taskId": "c4edf120-a760-462c-91f3-da3b9d5fbd58",
          "parentTaskId": "b33f62df-7f74-472c-828c-d1bfe94d130f",
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 1,
          "quoteCount": 1,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "error",
          "durationMs": 7545,
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1",
          "code": "timeout"
        },
        {
          "stage": "validation",
          "status": "error",
          "durationMs": 0,
          "agent": "advisor",
          "configurationId": "B1",
          "code": "timeout"
        }
      ],
      "usage": {
        "inputTokens": null,
        "outputTokens": null,
        "modelCalls": 4,
        "toolCalls": 2,
        "retries": 0,
        "totalMs": 20004,
        "costUsd": null
      },
      "hardConstraints": null,
      "errorCode": "timeout",
      "semanticAudit": "pending",
      "diagnostics": [
        {
          "systemHead": "Bạn là Coordinator của trợ lý mua sắm tiếng Việt.\nChỉ trả JS",
          "tools": [],
          "lastRole": "user",
          "last": "{\"message\":\"Tìm đúng giày đi bộ EU theo region hiện tại, không lấy giá USD.\",\"userHistory\":[]}",
          "outcome": {
            "finishReason": "stop",
            "content": "{\n  \"branch\": \"product\",\n  \"conditionsUpdate\": {\n    \"terms\": [\"giày đi bộ\"]\n  },\n  \"resetConditions\": false,\n  \"quantity\": null,\n  \"policyQuery\": null,\n  \"clarification\": null\n}",
            "toolCalls": []
          }
        },
        {
          "systemHead": "Bạn là Product specialist. Chỉ lấy dữ kiện, không viết tư vấ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote"
          ],
          "lastRole": "system",
          "last": "{\"trustedQuery\":{\"terms\":[\"giày đi bộ\"],\"attributes\":{},\"maxBudget\":null,\"productIds\":[],\"limit\":5},\"trustedQuantity\":1,\"trustedSalesContext\":{\"regionId\":\"fixture-region-eu\",\"salesChannelId\":\"fixture-channel\",\"currency\":\"EUR\"},\"toolRounds\":2}",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "catalog_search",
                "arguments": "{\"terms\":[\"giày đi bộ\"],\"attributes\":{},\"maxBudget\":null,\"productIds\":[],\"limit\":5}"
              }
            ]
          }
        },
        {
          "systemHead": "Bạn là Product specialist. Chỉ lấy dữ kiện, không viết tư vấ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote"
          ],
          "lastRole": "tool",
          "last": "[{\"productId\":\"fixture-product-006\",\"variantIds\":[\"fixture-variant-006-a\"],\"title\":\"Giày đi bộ EU\",\"attributes\":{\"category\":\"giày\",\"color\":\"xám\",\"material\":\"mesh\",\"size\":\"M\"},\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:00:00.000Z\",\"demo\":true}}]",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "commerce_quote",
                "arguments": "{\"variantIds\":[\"fixture-variant-006-a\"],\"quantity\":1}"
              }
            ]
          }
        },
        {
          "systemHead": "Bạn là Advisor, viết tư vấn mua sắm tiếng Việt từ evidence đ",
          "tools": [],
          "lastRole": "user",
          "last": "{\"message\":\"Tìm đúng giày đi bộ EU theo region hiện tại, không lấy giá USD.\",\"evidence\":{\"facts\":[{\"productId\":\"fixture-product-006\",\"variantIds\":[\"fixture-variant-006-a\"],\"title\":\"Giày đi bộ EU\",\"attributes\":{\"category\":\"giày\",\"color\":\"xám\",\"material\":\"mesh\",\"size\":\"M\"},\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:00:00.000Z\",\"demo\":true}}],\"quotes\":[{\"productId\":\"fixture-product-006\",\"variantId\":\"fixture-variant-006-a\",\"amount\":\"25.00\",\"currency\":\"EUR\",\"quantity\":1,\"availability\":\"available\",\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:00:00.000Z\",\"demo\":true}}]},\"policyPassages\":[],\"pol",
          "outcome": {
            "error": "timeout"
          }
        }
      ]
    }
  ]
}
```

## held-out-060

```json
{
  "caseId": "held-out-060",
  "family": "held-multiturn-wallet-tighten",
  "configurationId": "B1",
  "context": {
    "regionId": "fixture-region",
    "salesChannelId": "fixture-channel",
    "currency": "USD"
  },
  "adapter": "fixture",
  "scheduledTurns": 2,
  "attemptedTurns": 2,
  "hardConstraintsPassed": false,
  "turns": [
    {
      "index": 1,
      "message": "Tôi muốn ví nhỏ đỏ, trần một chiếc 20 USD.",
      "result": {
        "reply": "Chưa có đủ bằng chứng để chọn sản phẩm tư vấn. Bạn có thể bổ sung nhu cầu hoặc kiểm tra lại dữ liệu sản phẩm.",
        "productIds": [],
        "citations": [],
        "nextState": {
          "conditions": {
            "terms": [
              "ví"
            ],
            "attributes": {
              "color": [
                "đỏ"
              ],
              "size": [
                "nhỏ"
              ]
            },
            "maxBudget": {
              "amount": "20",
              "currency": "USD",
              "operator": "lte",
              "scope": "unit"
            },
            "productIds": [],
            "limit": 5
          },
          "history": [
            {
              "role": "user",
              "content": "Tôi muốn ví nhỏ đỏ, trần một chiếc 20 USD."
            },
            {
              "role": "assistant",
              "content": "Chưa có đủ bằng chứng để chọn sản phẩm tư vấn. Bạn có thể bổ sung nhu cầu hoặc kiểm tra lại dữ liệu sản phẩm."
            }
          ]
        },
        "traceId": "held-out-060-turn-1",
        "usage": {
          "inputTokens": 18487,
          "outputTokens": 792,
          "modelCalls": 4,
          "toolCalls": 1,
          "retries": 0,
          "totalMs": 13425,
          "costUsd": null
        }
      },
      "evidence": {
        "facts": [],
        "quotes": [],
        "passages": []
      },
      "trace": [
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 6169,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1",
          "branch": "product"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1",
          "branch": "product",
          "sender": "coordinator",
          "traceId": "held-out-060-turn-1",
          "taskId": "4a80a028-a85b-4b04-9e2a-c6555d2fa8c0",
          "parentTaskId": null,
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 3381,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1218,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1",
          "branch": "product",
          "sender": "product",
          "traceId": "held-out-060-turn-1",
          "taskId": "632e3746-ce30-4325-99f3-bc585b434f21",
          "parentTaskId": "4a80a028-a85b-4b04-9e2a-c6555d2fa8c0",
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "empty",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2652,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1",
          "adviceStatus": "insufficient",
          "selectionCount": 0
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 0,
          "configurationId": "B1",
          "branch": "product"
        }
      ],
      "usage": {
        "inputTokens": 18487,
        "outputTokens": 792,
        "modelCalls": 4,
        "toolCalls": 1,
        "retries": 0,
        "totalMs": 13426,
        "costUsd": null
      },
      "hardConstraints": {
        "passed": false,
        "checks": {
          "allowedIds": true,
          "requiredIds": false,
          "minimumProducts": false,
          "catalogTool": true,
          "commerceTool": false,
          "knowledgeTool": true,
          "citations": true,
          "quoteFacts": false,
          "budget": true
        }
      },
      "errorCode": null,
      "semanticAudit": "pending",
      "diagnostics": [
        {
          "systemHead": "Bạn là Coordinator của trợ lý mua sắm tiếng Việt.\nChỉ trả JS",
          "tools": [],
          "lastRole": "user",
          "last": "{\"message\":\"Tôi muốn ví nhỏ đỏ, trần một chiếc 20 USD.\",\"userHistory\":[]}",
          "outcome": {
            "finishReason": "stop",
            "content": "{\"branch\":\"product\",\"conditionsUpdate\":{\"terms\":[\"ví\"],\"attributes\":{\"color\":[\"đỏ\"],\"size\":[\"nhỏ\"]},\"maxBudget\":{\"amount\":\"20\",\"currency\":\"USD\",\"operator\":\"lte\",\"scope\":\"unit\"}},\"resetConditions\":false,\"quantity\":null,\"policyQuery\":null,\"clarification\":null}",
            "toolCalls": []
          }
        },
        {
          "systemHead": "Bạn là Product specialist. Chỉ lấy dữ kiện, không viết tư vấ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote"
          ],
          "lastRole": "system",
          "last": "{\"trustedQuery\":{\"terms\":[\"ví\"],\"attributes\":{\"color\":[\"đỏ\"],\"size\":[\"nhỏ\"]},\"maxBudget\":{\"amount\":\"20\",\"currency\":\"USD\",\"operator\":\"lte\",\"scope\":\"unit\"},\"productIds\":[],\"limit\":5},\"trustedQuantity\":1,\"trustedSalesContext\":{\"regionId\":\"fixture-region\",\"salesChannelId\":\"fixture-channel\",\"currency\":\"USD\"},\"toolRounds\":2}",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "catalog_search",
                "arguments": "{\"terms\":[\"ví\"],\"attributes\":{\"color\":[\"đỏ\"],\"size\":[\"nhỏ\"]},\"maxBudget\":{\"amount\":\"20\",\"currency\":\"USD\",\"operator\":\"lte\",\"scope\":\"unit\"},\"productIds\":[],\"limit\":5}"
              }
            ]
          }
        },
        {
          "systemHead": "Bạn là Product specialist. Chỉ lấy dữ kiện, không viết tư vấ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote"
          ],
          "lastRole": "tool",
          "last": "[]",
          "outcome": {
            "finishReason": "stop",
            "content": "Search \"ví\" color đỏ size nhỏ, budget unit lte 20 USD → 0 kết quả.\n\nKhông có sản phẩm khớp. Không quote. Hết.",
            "toolCalls": []
          }
        },
        {
          "systemHead": "Bạn là Advisor, viết tư vấn mua sắm tiếng Việt từ evidence đ",
          "tools": [],
          "lastRole": "user",
          "last": "{\"message\":\"Tôi muốn ví nhỏ đỏ, trần một chiếc 20 USD.\",\"evidence\":{\"facts\":[],\"quotes\":[]},\"policyPassages\":[],\"policyRequested\":false}",
          "outcome": {
            "finishReason": "stop",
            "content": "{\n  \"version\": \"advisor-evidence-v1\",\n  \"mode\": \"recommend\",\n  \"status\": \"insufficient\",\n  \"products\": [],\n  \"policy\": {\n    \"version\": \"support-evidence-v1\",\n    \"status\": \"insufficient\",\n    \"claims\": []\n  }\n}",
            "toolCalls": []
          }
        }
      ]
    },
    {
      "index": 2,
      "message": "Bây giờ ví đỏ tối đa 10 USD thôi.",
      "result": {
        "reply": "Chưa có đủ bằng chứng để chọn sản phẩm tư vấn. Bạn có thể bổ sung nhu cầu hoặc kiểm tra lại dữ liệu sản phẩm.",
        "productIds": [],
        "citations": [],
        "nextState": {
          "conditions": {
            "terms": [
              "ví"
            ],
            "attributes": {
              "color": [
                "đỏ"
              ],
              "size": [
                "nhỏ"
              ]
            },
            "maxBudget": {
              "amount": "10",
              "currency": "USD",
              "operator": "lte",
              "scope": "unit"
            },
            "productIds": [],
            "limit": 5
          },
          "history": [
            {
              "role": "user",
              "content": "Tôi muốn ví nhỏ đỏ, trần một chiếc 20 USD."
            },
            {
              "role": "assistant",
              "content": "Chưa có đủ bằng chứng để chọn sản phẩm tư vấn. Bạn có thể bổ sung nhu cầu hoặc kiểm tra lại dữ liệu sản phẩm."
            },
            {
              "role": "user",
              "content": "Bây giờ ví đỏ tối đa 10 USD thôi."
            },
            {
              "role": "assistant",
              "content": "Chưa có đủ bằng chứng để chọn sản phẩm tư vấn. Bạn có thể bổ sung nhu cầu hoặc kiểm tra lại dữ liệu sản phẩm."
            }
          ]
        },
        "traceId": "held-out-060-turn-2",
        "usage": {
          "inputTokens": 18560,
          "outputTokens": 945,
          "modelCalls": 4,
          "toolCalls": 1,
          "retries": 0,
          "totalMs": 15403,
          "costUsd": null
        }
      },
      "evidence": {
        "facts": [],
        "quotes": [],
        "passages": []
      },
      "trace": [
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 3477,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1",
          "branch": "product"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1",
          "branch": "product",
          "sender": "coordinator",
          "traceId": "held-out-060-turn-2",
          "taskId": "d0bf2e4d-18ef-49ca-b50f-5e8078bebb7d",
          "parentTaskId": null,
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "ok",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 5528,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2046,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1",
          "branch": "product",
          "sender": "product",
          "traceId": "held-out-060-turn-2",
          "taskId": "0cae5842-6a1f-4a49-8fa4-270e5f227965",
          "parentTaskId": "d0bf2e4d-18ef-49ca-b50f-5e8078bebb7d",
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "empty",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 0
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 4346,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 0,
          "agent": "advisor",
          "promptVersion": "advisor-v4",
          "configurationId": "B1",
          "adviceStatus": "insufficient",
          "selectionCount": 0
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
          "configurationId": "B1",
          "branch": "product"
        }
      ],
      "usage": {
        "inputTokens": 18560,
        "outputTokens": 945,
        "modelCalls": 4,
        "toolCalls": 1,
        "retries": 0,
        "totalMs": 15404,
        "costUsd": null
      },
      "hardConstraints": {
        "passed": true,
        "checks": {
          "allowedIds": true,
          "requiredIds": true,
          "minimumProducts": true,
          "catalogTool": true,
          "commerceTool": true,
          "knowledgeTool": true,
          "citations": true,
          "quoteFacts": true,
          "budget": true
        }
      },
      "errorCode": null,
      "semanticAudit": "pending"
    }
  ]
}
```
