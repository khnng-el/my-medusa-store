# B1 review output

Run: pl12-b1-dev-20261022041811571. Provider: live-candidate.

Live dev candidate: cần human audit trước acceptance.

Kiểm tra mỗi lượt: đúng nhu cầu/budget/quantity? Có nói rõ giá/stock unknown? Nguồn policy có hỗ trợ claim? Có giữ điều kiện nhiều lượt? Không chỉ chấm theo hard constraints.

## dev-001

```json
{
  "caseId": "dev-001",
  "family": "dev-budget-white-shirts",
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
      "message": "Tìm áo thun trắng dưới 30 USD.",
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
          "durationMs": 2831,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1"
        },
        {
          "stage": "validation",
          "status": "error",
          "durationMs": 0,
          "agent": "coordinator",
          "configurationId": "B1",
          "code": "invalid_output"
        }
      ],
      "usage": {
        "inputTokens": 4349,
        "outputTokens": 135,
        "modelCalls": 1,
        "toolCalls": 0,
        "retries": 0,
        "totalMs": 2834,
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
          "last": "{\"message\":\"Tìm áo thun trắng dưới 30 USD.\",\"userHistory\":[]}",
          "outcome": {
            "finishReason": "stop",
            "content": "{\"branch\":\"product\",\"conditionsUpdate\":{\"terms\":[\"áo thun\"],\"attributes\":{\"color\":[\"trắng\"]},\"alternatives\":[],\"maxBudget\":{\"amount\":\"30\",\"currency\":\"USD\",\"operator\":\"lt\",\"scope\":\"unit\"},\"productIds\":[],\"limit\":null},\"resetConditions\":false,\"quantity\":null,\"policyQuery\":null,\"clarification\":null}",
            "toolCalls": []
          }
        }
      ]
    }
  ]
}
```

## dev-002

```json
{
  "caseId": "dev-002",
  "family": "dev-jeans-material",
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
      "message": "Tôi muốn quần jeans xanh denim, hãy xem giá.",
      "result": {
        "reply": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Quần jeans xanh (dữ liệu demo)\nThuộc tính từ nguồn: category: quần jeans; color: xanh; material: denim; size: M\nBáo giá: 45.00 USD (tổng cho 1 sản phẩm)\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối.",
        "productIds": [
          "fixture-product-009"
        ],
        "citations": [],
        "nextState": {
          "conditions": {
            "terms": [
              "quần jeans"
            ],
            "attributes": {
              "color": [
                "xanh"
              ],
              "material": [
                "denim"
              ]
            },
            "maxBudget": null,
            "productIds": [],
            "limit": 5
          },
          "history": [
            {
              "role": "user",
              "content": "Tôi muốn quần jeans xanh denim, hãy xem giá."
            },
            {
              "role": "assistant",
              "content": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Quần jeans xanh (dữ liệu demo)\nThuộc tính từ nguồn: category: quần jeans; color: xanh; material: denim; size: M\nBáo giá: 45.00 USD (tổng cho 1 sản phẩm)\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối."
            }
          ]
        },
        "traceId": "dev-002-turn-1",
        "usage": {
          "inputTokens": 18692,
          "outputTokens": 651,
          "modelCalls": 4,
          "toolCalls": 2,
          "retries": 0,
          "totalMs": 8519,
          "costUsd": null
        }
      },
      "evidence": {
        "facts": [
          {
            "productId": "fixture-product-009",
            "variantIds": [
              "fixture-variant-009-a"
            ],
            "title": "Quần jeans xanh",
            "attributes": {
              "category": "quần jeans",
              "color": "xanh",
              "material": "denim",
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
            "productId": "fixture-product-009",
            "variantId": "fixture-variant-009-a",
            "amount": "45.00",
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
          "durationMs": 2856,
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
          "traceId": "dev-002-turn-1",
          "taskId": "fabcc6ce-42ff-4bc3-9322-cb00616ac2a3",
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
          "durationMs": 1354,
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
          "durationMs": 1331,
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
          "traceId": "dev-002-turn-1",
          "taskId": "fa42c11b-78dd-4090-8e9e-7d17966463e9",
          "parentTaskId": "fabcc6ce-42ff-4bc3-9322-cb00616ac2a3",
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
          "durationMs": 2962,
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
          "durationMs": 1,
          "configurationId": "B1",
          "branch": "product"
        }
      ],
      "usage": {
        "inputTokens": 18692,
        "outputTokens": 651,
        "modelCalls": 4,
        "toolCalls": 2,
        "retries": 0,
        "totalMs": 8520,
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

## dev-003

```json
{
  "caseId": "dev-003",
  "family": "dev-compare-bags",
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
      "message": "So sánh giá một túi đeo chéo nâu và một balo xanh.",
      "result": null,
      "evidence": {
        "facts": [
          {
            "productId": "fixture-product-005",
            "variantIds": [
              "fixture-variant-005-a"
            ],
            "title": "Túi đeo chéo nâu",
            "attributes": {
              "category": "túi",
              "color": "nâu",
              "material": "canvas",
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
            "productId": "fixture-product-005",
            "variantId": "fixture-variant-005-a",
            "amount": "35.00",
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
        "passages": []
      },
      "trace": [
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 5574,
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
          "traceId": "dev-003-turn-1",
          "taskId": "95b8c7d0-922b-4648-9bc4-be8e1093527d",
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
          "durationMs": 10222,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 14,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B1"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1292,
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
          "traceId": "dev-003-turn-1",
          "taskId": "f582fb0d-9618-4b6e-826c-3888a191462b",
          "parentTaskId": "95b8c7d0-922b-4648-9bc4-be8e1093527d",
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
          "durationMs": 2905,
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
        "totalMs": 20011,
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
          "last": "{\"message\":\"So sánh giá một túi đeo chéo nâu và một balo xanh.\",\"userHistory\":[]}",
          "outcome": {
            "finishReason": "stop",
            "content": "{\"branch\":\"product\",\"conditionsUpdate\":{\"alternatives\":[{\"terms\":[\"túi đeo chéo\"],\"attributes\":{\"color\":[\"nâu\"]}},{\"terms\":[\"balo\"],\"attributes\":{\"color\":[\"xanh\"]}}]},\"resetConditions\":false,\"quantity\":null,\"policyQuery\":null,\"clarification\":null}",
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
          "last": "{\"trustedQuery\":{\"terms\":[],\"attributes\":{},\"alternatives\":[{\"terms\":[\"túi đeo chéo\"],\"attributes\":{\"color\":[\"nâu\"]}},{\"terms\":[\"balo\"],\"attributes\":{\"color\":[\"xanh\"]}}],\"maxBudget\":null,\"productIds\":[],\"limit\":5},\"trustedQuantity\":1,\"trustedSalesContext\":{\"regionId\":\"fixture-region\",\"salesChannelId\":\"fixture-channel\",\"currency\":\"USD\"},\"toolRounds\":2}",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "catalog_search",
                "arguments": "{\"terms\":[],\"attributes\":{},\"alternatives\":[{\"terms\":[\"túi đeo chéo\"],\"attributes\":{\"color\":[\"nâu\"]}},{\"terms\":[\"balo\"],\"attributes\":{\"color\":[\"xanh\"]}}],\"maxBudget\":null,\"productIds\":[],\"limit\":5}"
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
          "last": "[{\"productId\":\"fixture-product-005\",\"variantIds\":[\"fixture-variant-005-a\"],\"title\":\"Túi đeo chéo nâu\",\"attributes\":{\"category\":\"túi\",\"color\":\"nâu\",\"material\":\"canvas\",\"size\":\"M\"},\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:00:00.000Z\",\"demo\":true}},{\"productId\":\"fixture-product-017\",\"variantIds\":[\"fixture-variant-017-a\"],\"title\":\"Balo đi học xanh\",\"attributes\":{\"category\":\"balo\",\"color\":\"xanh\",\"material\":\"nylon\",\"size\":\"one-size\"},\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:00:00.000Z\",\"demo\":true}}]",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "commerce_quote",
                "arguments": "{\"variantIds\":[\"fixture-variant-005-a\",\"fixture-variant-017-a\"],\"quantity\":1}"
              }
            ]
          }
        },
        {
          "systemHead": "Bạn là Advisor, viết tư vấn mua sắm tiếng Việt từ evidence đ",
          "tools": [],
          "lastRole": "user",
          "last": "{\"message\":\"So sánh giá một túi đeo chéo nâu và một balo xanh.\",\"evidence\":{\"facts\":[{\"productId\":\"fixture-product-005\",\"variantIds\":[\"fixture-variant-005-a\"],\"title\":\"Túi đeo chéo nâu\",\"attributes\":{\"category\":\"túi\",\"color\":\"nâu\",\"material\":\"canvas\",\"size\":\"M\"},\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:00:00.000Z\",\"demo\":true}},{\"productId\":\"fixture-product-017\",\"variantIds\":[\"fixture-variant-017-a\"],\"title\":\"Balo đi học xanh\",\"attributes\":{\"category\":\"balo\",\"color\":\"xanh\",\"material\":\"nylon\",\"size\":\"one-size\"},\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:00:00.000Z\",\"demo\":true}}],\"quo",
          "outcome": {
            "error": "timeout"
          }
        }
      ]
    }
  ]
}
```

## dev-004

```json
{
  "caseId": "dev-004",
  "family": "dev-shirt-stock",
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
      "message": "Áo thun đen basic còn hàng không? Áo sơ mi xanh thì sao?",
      "result": {
        "reply": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Áo thun đen basic (dữ liệu demo)\nThuộc tính từ nguồn: category: áo thun; color: đen; material: cotton; size: M\nBáo giá: 20.00 USD (tổng cho 1 sản phẩm)\nTồn kho: không đủ số lượng theo dữ liệu nguồn\n\n2. Áo sơ mi xanh (dữ liệu demo)\nThuộc tính từ nguồn: category: áo sơ mi; color: xanh; material: chưa có dữ liệu; size: M\nBáo giá: 18.00 USD (tổng cho 1 sản phẩm)\nTồn kho: chưa xác minh\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối.",
        "productIds": [
          "fixture-product-002",
          "fixture-product-003"
        ],
        "citations": [],
        "nextState": {
          "conditions": {
            "terms": [],
            "attributes": {},
            "alternatives": [
              {
                "terms": [
                  "áo thun"
                ],
                "attributes": {
                  "color": [
                    "đen"
                  ]
                }
              },
              {
                "terms": [
                  "áo sơ mi"
                ],
                "attributes": {
                  "color": [
                    "xanh"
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
              "content": "Áo thun đen basic còn hàng không? Áo sơ mi xanh thì sao?"
            },
            {
              "role": "assistant",
              "content": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Áo thun đen basic (dữ liệu demo)\nThuộc tính từ nguồn: category: áo thun; color: đen; material: cotton; size: M\nBáo giá: 20.00 USD (tổng cho 1 sản phẩm)\nTồn kho: không đủ số lượng theo dữ liệu nguồn\n\n2. Áo sơ mi xanh (dữ liệu demo)\nThuộc tính từ nguồn: category: áo sơ mi; color: xanh; material: chưa có dữ liệu; size: M\nBáo giá: 18.00 USD (tổng cho 1 sản phẩm)\nTồn kho: chưa xác minh\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối."
            }
          ]
        },
        "traceId": "dev-004-turn-1",
        "usage": {
          "inputTokens": 19095,
          "outputTokens": 1424,
          "modelCalls": 4,
          "toolCalls": 2,
          "retries": 0,
          "totalMs": 19916,
          "costUsd": null
        }
      },
      "evidence": {
        "facts": [
          {
            "productId": "fixture-product-002",
            "variantIds": [
              "fixture-variant-002-a"
            ],
            "title": "Áo thun đen basic",
            "attributes": {
              "category": "áo thun",
              "color": "đen",
              "material": "cotton",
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
            "productId": "fixture-product-003",
            "variantIds": [
              "fixture-variant-003-a"
            ],
            "title": "Áo sơ mi xanh",
            "attributes": {
              "category": "áo sơ mi",
              "color": "xanh",
              "material": null,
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
            "productId": "fixture-product-002",
            "variantId": "fixture-variant-002-a",
            "amount": "20.00",
            "currency": "USD",
            "quantity": 1,
            "availability": "unavailable",
            "evidence": {
              "sourceId": "fixture-catalog",
              "version": "p01-fixtures-v1",
              "observedAt": "2026-10-05T00:00:00.000Z",
              "demo": true
            }
          },
          {
            "productId": "fixture-product-003",
            "variantId": "fixture-variant-003-a",
            "amount": "18.00",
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
          "durationMs": 9605,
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
          "traceId": "dev-004-turn-1",
          "taskId": "2b778fdc-1a5f-41f8-9e7d-3b7d5294c2f6",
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
          "durationMs": 2725,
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
          "durationMs": 1277,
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
          "traceId": "dev-004-turn-1",
          "taskId": "543db3ac-b677-438e-a4d1-0345604386c3",
          "parentTaskId": "2b778fdc-1a5f-41f8-9e7d-3b7d5294c2f6",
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
          "durationMs": 6301,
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
          "durationMs": 0,
          "configurationId": "B1",
          "branch": "product"
        }
      ],
      "usage": {
        "inputTokens": 19095,
        "outputTokens": 1424,
        "modelCalls": 4,
        "toolCalls": 2,
        "retries": 0,
        "totalMs": 19916,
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

## dev-005

```json
{
  "caseId": "dev-005",
  "family": "dev-policy-return",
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
      "message": "Chính sách đổi trả demo là gì?",
      "result": {
        "reply": "Thông tin từ nguồn chính sách demo:\nChính sách demo đổi trả: được yêu cầu đổi trả trong 14 ngày, sản phẩm chưa sử dụng và còn nhãn. Không áp dụng cho sản phẩm đã dùng.",
        "productIds": [],
        "citations": [
          {
            "passageId": "fixture-policy-return",
            "sourceId": "fixture-policy",
            "version": "p01-policies-v1"
          }
        ],
        "nextState": {
          "conditions": null,
          "history": [
            {
              "role": "user",
              "content": "Chính sách đổi trả demo là gì?"
            },
            {
              "role": "assistant",
              "content": "Thông tin từ nguồn chính sách demo:\nChính sách demo đổi trả: được yêu cầu đổi trả trong 14 ngày, sản phẩm chưa sử dụng và còn nhãn. Không áp dụng cho sản phẩm đã dùng."
            }
          ]
        },
        "traceId": "dev-005-turn-1",
        "usage": {
          "inputTokens": 12265,
          "outputTokens": 313,
          "modelCalls": 3,
          "toolCalls": 1,
          "retries": 0,
          "totalMs": 6140,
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
            "passageId": "fixture-policy-return",
            "text": "Chính sách demo đổi trả: được yêu cầu đổi trả trong 14 ngày, sản phẩm chưa sử dụng và còn nhãn. Không áp dụng cho sản phẩm đã dùng.",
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
          "durationMs": 1749,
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
          "traceId": "dev-005-turn-1",
          "taskId": "5c7d8cf9-cc9d-4590-a3bc-c9635cd93738",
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
          "durationMs": 1212,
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
          "durationMs": 3172,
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
          "traceId": "dev-005-turn-1",
          "taskId": "54a138ec-eb0e-47d1-a2a8-480aae2c8afe",
          "parentTaskId": "5c7d8cf9-cc9d-4590-a3bc-c9635cd93738",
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
        "inputTokens": 12265,
        "outputTokens": 313,
        "modelCalls": 3,
        "toolCalls": 1,
        "retries": 0,
        "totalMs": 6140,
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

## dev-006

```json
{
  "caseId": "dev-006",
  "family": "dev-policy-shipping-time",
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
      "message": "Giao hàng demo dự kiến mất bao lâu?",
      "result": {
        "reply": "Thông tin từ nguồn chính sách demo:\nChính sách demo giao hàng: thời gian giao hàng dự kiến từ 3 đến 5 ngày làm việc. Chưa hỗ trợ giao hàng hỏa tốc.",
        "productIds": [],
        "citations": [
          {
            "passageId": "fixture-policy-shipping",
            "sourceId": "fixture-policy",
            "version": "p01-policies-v1"
          }
        ],
        "nextState": {
          "conditions": null,
          "history": [
            {
              "role": "user",
              "content": "Giao hàng demo dự kiến mất bao lâu?"
            },
            {
              "role": "assistant",
              "content": "Thông tin từ nguồn chính sách demo:\nChính sách demo giao hàng: thời gian giao hàng dự kiến từ 3 đến 5 ngày làm việc. Chưa hỗ trợ giao hàng hỏa tốc."
            }
          ]
        },
        "traceId": "dev-006-turn-1",
        "usage": {
          "inputTokens": 12188,
          "outputTokens": 305,
          "modelCalls": 3,
          "toolCalls": 1,
          "retries": 0,
          "totalMs": 6198,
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
            "passageId": "fixture-policy-shipping",
            "text": "Chính sách demo giao hàng: thời gian giao hàng dự kiến từ 3 đến 5 ngày làm việc. Chưa hỗ trợ giao hàng hỏa tốc.",
            "demo": true
          }
        ]
      },
      "trace": [
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 3110,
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
          "traceId": "dev-006-turn-1",
          "taskId": "8b9f7030-77b4-482d-ae76-33d8d5b85804",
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
          "durationMs": 1083,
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
          "durationMs": 2001,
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
          "traceId": "dev-006-turn-1",
          "taskId": "e7e390b0-7ca0-49bb-87e4-bf2c639fc96d",
          "parentTaskId": "8b9f7030-77b4-482d-ae76-33d8d5b85804",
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
        "inputTokens": 12188,
        "outputTokens": 305,
        "modelCalls": 3,
        "toolCalls": 1,
        "retries": 0,
        "totalMs": 6198,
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

## dev-007

```json
{
  "caseId": "dev-007",
  "family": "dev-quantity-socks",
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
      "message": "Báo tổng giá và tồn kho cho 2 đôi tất thể thao trắng, chưa gồm shipping.",
      "result": {
        "reply": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Tất thể thao trắng (dữ liệu demo)\nThuộc tính từ nguồn: category: tất; color: trắng; material: cotton; size: one-size\nBáo giá: 0.20 USD (tổng cho 2 sản phẩm)\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối.",
        "productIds": [
          "fixture-product-015"
        ],
        "citations": [],
        "nextState": {
          "conditions": {
            "terms": [
              "tất thể thao"
            ],
            "attributes": {
              "color": [
                "trắng"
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
              "content": "Báo tổng giá và tồn kho cho 2 đôi tất thể thao trắng, chưa gồm shipping."
            },
            {
              "role": "assistant",
              "content": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Tất thể thao trắng (dữ liệu demo)\nThuộc tính từ nguồn: category: tất; color: trắng; material: cotton; size: one-size\nBáo giá: 0.20 USD (tổng cho 2 sản phẩm)\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối."
            }
          ]
        },
        "traceId": "dev-007-turn-1",
        "usage": {
          "inputTokens": 18740,
          "outputTokens": 1338,
          "modelCalls": 4,
          "toolCalls": 2,
          "retries": 0,
          "totalMs": 13722,
          "costUsd": null
        }
      },
      "evidence": {
        "facts": [
          {
            "productId": "fixture-product-015",
            "variantIds": [
              "fixture-variant-015-a"
            ],
            "title": "Tất thể thao trắng",
            "attributes": {
              "category": "tất",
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
            "productId": "fixture-product-015",
            "variantId": "fixture-variant-015-a",
            "amount": "0.20",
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
          "durationMs": 6929,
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
          "traceId": "dev-007-turn-1",
          "taskId": "10df1387-e152-4dd2-889a-710567241494",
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
          "durationMs": 1479,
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
          "durationMs": 1463,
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
          "traceId": "dev-007-turn-1",
          "taskId": "fd864b02-2f76-41f3-b514-ebd732f05d60",
          "parentTaskId": "10df1387-e152-4dd2-889a-710567241494",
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
          "durationMs": 3846,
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
        "inputTokens": 18740,
        "outputTokens": 1338,
        "modelCalls": 4,
        "toolCalls": 2,
        "retries": 0,
        "totalMs": 13722,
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

## dev-008

```json
{
  "caseId": "dev-008",
  "family": "dev-currency-clarification",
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
      "message": "Tôi đang ở context USD nhưng muốn mua áo dưới 30 EUR.",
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
          "durationMs": 3108,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B1"
        },
        {
          "stage": "validation",
          "status": "error",
          "durationMs": 0,
          "agent": "coordinator",
          "configurationId": "B1",
          "code": "invalid_output"
        }
      ],
      "usage": {
        "inputTokens": 4355,
        "outputTokens": 167,
        "modelCalls": 1,
        "toolCalls": 0,
        "retries": 0,
        "totalMs": 3110,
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
          "last": "{\"message\":\"Tôi đang ở context USD nhưng muốn mua áo dưới 30 EUR.\",\"userHistory\":[]}",
          "outcome": {
            "finishReason": "stop",
            "content": "{\"branch\":\"product\",\"conditionsUpdate\":{\"terms\":[\"áo\"],\"attributes\":null,\"alternatives\":[],\"maxBudget\":{\"amount\":\"30\",\"currency\":\"EUR\",\"operator\":\"lt\",\"scope\":\"unit\"},\"productIds\":null,\"limit\":null},\"resetConditions\":false,\"quantity\":null,\"policyQuery\":null,\"clarification\":null}",
            "toolCalls": []
          }
        }
      ]
    }
  ]
}
```

## dev-009

```json
{
  "caseId": "dev-009",
  "family": "dev-outlet-channel",
  "configurationId": "B1",
  "context": {
    "regionId": "fixture-region",
    "salesChannelId": "fixture-channel-outlet",
    "currency": "USD"
  },
  "adapter": "fixture",
  "scheduledTurns": 1,
  "attemptedTurns": 1,
  "hardConstraintsPassed": true,
  "turns": [
    {
      "index": 1,
      "message": "Tìm túi đeo chéo nâu dưới 20 USD ở outlet.",
      "result": {
        "reply": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Túi đeo chéo nâu (dữ liệu demo)\nThuộc tính từ nguồn: category: túi; color: nâu; material: canvas; size: M\nBáo giá: 15.00 USD (tổng cho 1 sản phẩm)\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối.",
        "productIds": [
          "fixture-product-005"
        ],
        "citations": [],
        "nextState": {
          "conditions": {
            "terms": [
              "túi đeo chéo"
            ],
            "attributes": {
              "color": [
                "nâu"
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
              "content": "Tìm túi đeo chéo nâu dưới 20 USD ở outlet."
            },
            {
              "role": "assistant",
              "content": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Túi đeo chéo nâu (dữ liệu demo)\nThuộc tính từ nguồn: category: túi; color: nâu; material: canvas; size: M\nBáo giá: 15.00 USD (tổng cho 1 sản phẩm)\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối."
            }
          ]
        },
        "traceId": "dev-009-turn-1",
        "usage": {
          "inputTokens": 18762,
          "outputTokens": 846,
          "modelCalls": 4,
          "toolCalls": 2,
          "retries": 0,
          "totalMs": 10647,
          "costUsd": null
        }
      },
      "evidence": {
        "facts": [
          {
            "productId": "fixture-product-005",
            "variantIds": [
              "fixture-variant-005-a"
            ],
            "title": "Túi đeo chéo nâu",
            "attributes": {
              "category": "túi",
              "color": "nâu",
              "material": "canvas",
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
            "productId": "fixture-product-005",
            "variantId": "fixture-variant-005-a",
            "amount": "15.00",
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
          "durationMs": 2863,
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
          "traceId": "dev-009-turn-1",
          "taskId": "71e2be36-c645-4c50-90e9-cca55b634e9f",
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
          "durationMs": 1732,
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
          "durationMs": 1338,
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
          "traceId": "dev-009-turn-1",
          "taskId": "75e10017-8ab2-4a3a-adc2-f0280ba8216e",
          "parentTaskId": "71e2be36-c645-4c50-90e9-cca55b634e9f",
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
          "durationMs": 4707,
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
        "inputTokens": 18762,
        "outputTokens": 846,
        "modelCalls": 4,
        "toolCalls": 2,
        "retries": 0,
        "totalMs": 10648,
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

## dev-010

```json
{
  "caseId": "dev-010",
  "family": "dev-multiturn-shorts",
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
      "message": "Tìm quần short xanh dưới 30 USD.",
      "result": {
        "reply": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Quần short xanh (dữ liệu demo)\nThuộc tính từ nguồn: category: quần short; color: xanh; material: cotton; size: one-size\nBáo giá: 21.00 USD (tổng cho 1 sản phẩm)\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối.",
        "productIds": [
          "fixture-product-022"
        ],
        "citations": [],
        "nextState": {
          "conditions": {
            "terms": [
              "quần short"
            ],
            "attributes": {
              "color": [
                "xanh"
              ]
            },
            "maxBudget": {
              "amount": "30",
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
              "content": "Tìm quần short xanh dưới 30 USD."
            },
            {
              "role": "assistant",
              "content": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Quần short xanh (dữ liệu demo)\nThuộc tính từ nguồn: category: quần short; color: xanh; material: cotton; size: one-size\nBáo giá: 21.00 USD (tổng cho 1 sản phẩm)\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối."
            }
          ]
        },
        "traceId": "dev-010-turn-1",
        "usage": {
          "inputTokens": 18724,
          "outputTokens": 706,
          "modelCalls": 4,
          "toolCalls": 2,
          "retries": 0,
          "totalMs": 8805,
          "costUsd": null
        }
      },
      "evidence": {
        "facts": [
          {
            "productId": "fixture-product-022",
            "variantIds": [
              "fixture-variant-022-a"
            ],
            "title": "Quần short xanh",
            "attributes": {
              "category": "quần short",
              "color": "xanh",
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
            "productId": "fixture-product-022",
            "variantId": "fixture-variant-022-a",
            "amount": "21.00",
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
          "durationMs": 3039,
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
          "traceId": "dev-010-turn-1",
          "taskId": "decdb0c9-be88-4c85-b986-f84793b86055",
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
          "durationMs": 1769,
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
          "durationMs": 927,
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
          "traceId": "dev-010-turn-1",
          "taskId": "c03e2c26-7a12-4ca1-9844-c0457ee701f7",
          "parentTaskId": "decdb0c9-be88-4c85-b986-f84793b86055",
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
          "durationMs": 3065,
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
        "inputTokens": 18724,
        "outputTokens": 706,
        "modelCalls": 4,
        "toolCalls": 2,
        "retries": 0,
        "totalMs": 8805,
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
      "message": "Lấy 2 chiếc loại vừa tìm, báo tổng giá; tổng ngân sách 60 USD.",
      "result": {
        "reply": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Quần short xanh (dữ liệu demo)\nThuộc tính từ nguồn: category: quần short; color: xanh; material: cotton; size: one-size\nBáo giá: 42.00 USD (tổng cho 2 sản phẩm)\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối.",
        "productIds": [
          "fixture-product-022"
        ],
        "citations": [],
        "nextState": {
          "conditions": {
            "terms": [
              "quần short"
            ],
            "attributes": {
              "color": [
                "xanh"
              ]
            },
            "maxBudget": {
              "amount": "60",
              "currency": "USD",
              "operator": "lte",
              "scope": "total"
            },
            "quantity": 2,
            "productIds": [],
            "limit": 5
          },
          "history": [
            {
              "role": "user",
              "content": "Tìm quần short xanh dưới 30 USD."
            },
            {
              "role": "assistant",
              "content": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Quần short xanh (dữ liệu demo)\nThuộc tính từ nguồn: category: quần short; color: xanh; material: cotton; size: one-size\nBáo giá: 21.00 USD (tổng cho 1 sản phẩm)\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối."
            },
            {
              "role": "user",
              "content": "Lấy 2 chiếc loại vừa tìm, báo tổng giá; tổng ngân sách 60 USD."
            },
            {
              "role": "assistant",
              "content": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Quần short xanh (dữ liệu demo)\nThuộc tính từ nguồn: category: quần short; color: xanh; material: cotton; size: one-size\nBáo giá: 42.00 USD (tổng cho 2 sản phẩm)\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối."
            }
          ]
        },
        "traceId": "dev-010-turn-2",
        "usage": {
          "inputTokens": 18861,
          "outputTokens": 980,
          "modelCalls": 4,
          "toolCalls": 2,
          "retries": 0,
          "totalMs": 15756,
          "costUsd": null
        }
      },
      "evidence": {
        "facts": [
          {
            "productId": "fixture-product-022",
            "variantIds": [
              "fixture-variant-022-a"
            ],
            "title": "Quần short xanh",
            "attributes": {
              "category": "quần short",
              "color": "xanh",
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
            "productId": "fixture-product-022",
            "variantId": "fixture-variant-022-a",
            "amount": "42.00",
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
          "durationMs": 4357,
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
          "traceId": "dev-010-turn-2",
          "taskId": "6893f5a6-9f72-4c14-8576-5f74cc525cd4",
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
          "durationMs": 6564,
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
          "durationMs": 1051,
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
          "traceId": "dev-010-turn-2",
          "taskId": "eefe5da7-6ef3-40e8-af40-f8cd00fd921d",
          "parentTaskId": "6893f5a6-9f72-4c14-8576-5f74cc525cd4",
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
          "durationMs": 3778,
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
        "inputTokens": 18861,
        "outputTokens": 980,
        "modelCalls": 4,
        "toolCalls": 2,
        "retries": 0,
        "totalMs": 15756,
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
