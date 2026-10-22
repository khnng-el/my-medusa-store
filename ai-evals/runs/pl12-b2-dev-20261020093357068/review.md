# B2 review output

Run: pl12-b2-dev-20261020093357068. Provider: live-candidate.

Live dev candidate: cần human audit trước acceptance.

Kiểm tra mỗi lượt: đúng nhu cầu/budget/quantity? Có nói rõ giá/stock unknown? Nguồn policy có hỗ trợ claim? Có giữ điều kiện nhiều lượt? Không chỉ chấm theo hard constraints.

## dev-001

```json
{
  "caseId": "dev-001",
  "family": "dev-budget-white-shirts",
  "configurationId": "B2",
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
      "message": "Tìm áo thun trắng dưới 30 USD.",
      "result": {
        "reply": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Áo thun trắng cotton (dữ liệu demo)\nThuộc tính từ nguồn: category: áo thun; color: trắng; material: cotton; size: M\nBáo giá: 29.99 USD (tổng cho 1 sản phẩm)\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối.",
        "productIds": [
          "fixture-product-001"
        ],
        "citations": [],
        "nextState": {
          "conditions": {
            "terms": [
              "áo thun"
            ],
            "attributes": {
              "color": [
                "trắng"
              ],
              "category": [
                "áo thun"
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
              "content": "Tìm áo thun trắng dưới 30 USD."
            },
            {
              "role": "assistant",
              "content": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Áo thun trắng cotton (dữ liệu demo)\nThuộc tính từ nguồn: category: áo thun; color: trắng; material: cotton; size: M\nBáo giá: 29.99 USD (tổng cho 1 sản phẩm)\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối."
            }
          ]
        },
        "traceId": "dev-001-turn-1",
        "usage": {
          "inputTokens": 12612,
          "outputTokens": 758,
          "modelCalls": 3,
          "toolCalls": 2,
          "retries": 0,
          "totalMs": 6241,
          "costUsd": null
        }
      },
      "evidence": {
        "facts": [
          {
            "productId": "fixture-product-001",
            "variantIds": [
              "fixture-variant-001-a",
              "fixture-variant-001-b"
            ],
            "title": "Áo thun trắng cotton",
            "attributes": {
              "category": "áo thun",
              "color": "trắng",
              "material": "cotton",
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
            "productId": "fixture-product-001",
            "variantId": "fixture-variant-001-a",
            "amount": "29.99",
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
            "productId": "fixture-product-001",
            "variantId": "fixture-variant-001-b",
            "amount": "31.00",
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
          "durationMs": 3849,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v2",
          "configurationId": "B2"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v2",
          "configurationId": "B2",
          "branch": "product"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v2",
          "configurationId": "B2",
          "branch": "product",
          "sender": "coordinator",
          "traceId": "dev-001-turn-1",
          "taskId": "8439ec4b-9d5c-4c9f-abb2-8109e5a2f416",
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
          "durationMs": 1284,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v2",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 3,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v2",
          "configurationId": "B2"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1094,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v2",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 2,
          "tool": "commerce_quote",
          "agent": "product",
          "promptVersion": "product-v2",
          "configurationId": "B2"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
          "configurationId": "B2",
          "branch": "product",
          "adviceStatus": "selected",
          "selectionCount": 1
        }
      ],
      "usage": {
        "inputTokens": 12612,
        "outputTokens": 758,
        "modelCalls": 3,
        "toolCalls": 2,
        "retries": 0,
        "totalMs": 6243,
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

## dev-002

```json
{
  "caseId": "dev-002",
  "family": "dev-jeans-material",
  "configurationId": "B2",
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
      "message": "Tôi muốn quần jeans xanh denim, hãy xem giá.",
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
          "durationMs": 3569,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v2",
          "configurationId": "B2"
        },
        {
          "stage": "validation",
          "status": "error",
          "durationMs": 0,
          "agent": "coordinator",
          "configurationId": "B2",
          "code": "invalid_output"
        }
      ],
      "usage": {
        "inputTokens": 3872,
        "outputTokens": 285,
        "modelCalls": 1,
        "toolCalls": 0,
        "retries": 0,
        "totalMs": 3572,
        "costUsd": null
      },
      "hardConstraints": null,
      "errorCode": "invalid_output",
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
  "configurationId": "B2",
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
        "facts": [],
        "quotes": [],
        "passages": []
      },
      "trace": [
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 3292,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v2",
          "configurationId": "B2"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v2",
          "configurationId": "B2",
          "branch": "product"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v2",
          "configurationId": "B2",
          "branch": "product",
          "sender": "coordinator",
          "traceId": "dev-003-turn-1",
          "taskId": "6eca6f55-261c-4711-84f5-fcadcf68b743",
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
          "durationMs": 1319,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v2",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v2",
          "configurationId": "B2"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 791,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v2",
          "configurationId": "B2"
        },
        {
          "stage": "validation",
          "status": "error",
          "durationMs": 0,
          "agent": "product",
          "configurationId": "B2",
          "code": "invalid_output"
        }
      ],
      "usage": {
        "inputTokens": 12473,
        "outputTokens": 573,
        "modelCalls": 3,
        "toolCalls": 1,
        "retries": 0,
        "totalMs": 5405,
        "costUsd": null
      },
      "hardConstraints": null,
      "errorCode": "invalid_output",
      "semanticAudit": "pending"
    }
  ]
}
```

## dev-004

```json
{
  "caseId": "dev-004",
  "family": "dev-shirt-stock",
  "configurationId": "B2",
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
      "message": "Áo thun đen basic còn hàng không? Áo sơ mi xanh thì sao?",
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
          "durationMs": 2878,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v2",
          "configurationId": "B2"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v2",
          "configurationId": "B2",
          "branch": "product"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v2",
          "configurationId": "B2",
          "branch": "product",
          "sender": "coordinator",
          "traceId": "dev-004-turn-1",
          "taskId": "a32dedb7-7914-4d5a-b9be-8f1ccb047f29",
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
          "durationMs": 1533,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v2",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v2",
          "configurationId": "B2"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 664,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v2",
          "configurationId": "B2"
        },
        {
          "stage": "validation",
          "status": "error",
          "durationMs": 0,
          "agent": "product",
          "configurationId": "B2",
          "code": "invalid_output"
        }
      ],
      "usage": {
        "inputTokens": 12444,
        "outputTokens": 459,
        "modelCalls": 3,
        "toolCalls": 1,
        "retries": 0,
        "totalMs": 5078,
        "costUsd": null
      },
      "hardConstraints": null,
      "errorCode": "invalid_output",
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
  "configurationId": "B2",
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
          "inputTokens": 11785,
          "outputTokens": 314,
          "modelCalls": 3,
          "toolCalls": 1,
          "retries": 0,
          "totalMs": 4896,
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
          "durationMs": 1788,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v2",
          "configurationId": "B2"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v2",
          "configurationId": "B2",
          "branch": "policy"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B2",
          "branch": "policy",
          "sender": "coordinator",
          "traceId": "dev-005-turn-1",
          "taskId": "54ad14e1-9db9-4a49-a971-712afbe4d1a9",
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
          "durationMs": 1035,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 2,
          "tool": "knowledge_retrieve",
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B2"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2066,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B2"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 2,
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B2",
          "supportStatus": "supported",
          "claimCount": 1
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v2",
          "configurationId": "B2",
          "branch": "policy",
          "sender": "support",
          "traceId": "dev-005-turn-1",
          "taskId": "831e31d0-0722-4c66-b54b-a5a39bce2fb6",
          "parentTaskId": "54ad14e1-9db9-4a49-a971-712afbe4d1a9",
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
          "configurationId": "B2",
          "branch": "policy"
        }
      ],
      "usage": {
        "inputTokens": 11785,
        "outputTokens": 314,
        "modelCalls": 3,
        "toolCalls": 1,
        "retries": 0,
        "totalMs": 4897,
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
  "configurationId": "B2",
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
          "inputTokens": 11709,
          "outputTokens": 335,
          "modelCalls": 3,
          "toolCalls": 1,
          "retries": 0,
          "totalMs": 5185,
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
          "durationMs": 2067,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v2",
          "configurationId": "B2"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v2",
          "configurationId": "B2",
          "branch": "policy"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B2",
          "branch": "policy",
          "sender": "coordinator",
          "traceId": "dev-006-turn-1",
          "taskId": "582c7691-bd30-4f11-80fa-0b366b6887f9",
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
          "durationMs": 1375,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "knowledge_retrieve",
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B2"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1739,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B2"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 0,
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B2",
          "supportStatus": "supported",
          "claimCount": 1
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v2",
          "configurationId": "B2",
          "branch": "policy",
          "sender": "support",
          "traceId": "dev-006-turn-1",
          "taskId": "68bd5dc9-b201-41ef-8770-dc5937643227",
          "parentTaskId": "582c7691-bd30-4f11-80fa-0b366b6887f9",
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
          "configurationId": "B2",
          "branch": "policy"
        }
      ],
      "usage": {
        "inputTokens": 11709,
        "outputTokens": 335,
        "modelCalls": 3,
        "toolCalls": 1,
        "retries": 0,
        "totalMs": 5185,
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
  "configurationId": "B2",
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
      "message": "Báo tổng giá và tồn kho cho 2 đôi tất thể thao trắng, chưa gồm shipping.",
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
          "durationMs": 2473,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v2",
          "configurationId": "B2"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v2",
          "configurationId": "B2",
          "branch": "product"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v2",
          "configurationId": "B2",
          "branch": "product",
          "sender": "coordinator",
          "traceId": "dev-007-turn-1",
          "taskId": "fdcbc35a-99c6-4150-b522-4075f478b4c5",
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
          "durationMs": 1606,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v2",
          "configurationId": "B2"
        },
        {
          "stage": "validation",
          "status": "error",
          "durationMs": 0,
          "agent": "product",
          "configurationId": "B2",
          "code": "invalid_input"
        }
      ],
      "usage": {
        "inputTokens": 8109,
        "outputTokens": 411,
        "modelCalls": 2,
        "toolCalls": 0,
        "retries": 0,
        "totalMs": 4081,
        "costUsd": null
      },
      "hardConstraints": null,
      "errorCode": "invalid_input",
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
  "configurationId": "B2",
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
      "message": "Tôi đang ở context USD nhưng muốn mua áo dưới 30 EUR.",
      "result": {
        "reply": "Cửa hàng đang dùng USD. Bạn muốn đặt ngân sách bao nhiêu theo USD? Tôi chưa có dữ liệu tỷ giá.",
        "productIds": [],
        "citations": [],
        "nextState": {
          "conditions": {
            "terms": [
              "áo"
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
              "content": "Tôi đang ở context USD nhưng muốn mua áo dưới 30 EUR."
            },
            {
              "role": "assistant",
              "content": "Cửa hàng đang dùng USD. Bạn muốn đặt ngân sách bao nhiêu theo USD? Tôi chưa có dữ liệu tỷ giá."
            }
          ]
        },
        "traceId": "dev-008-turn-1",
        "usage": {
          "inputTokens": 3875,
          "outputTokens": 149,
          "modelCalls": 1,
          "toolCalls": 0,
          "retries": 0,
          "totalMs": 1852,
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
          "durationMs": 1851,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v2",
          "configurationId": "B2"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v2",
          "configurationId": "B2",
          "branch": "clarify"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
          "configurationId": "B2",
          "branch": "clarify"
        }
      ],
      "usage": {
        "inputTokens": 3875,
        "outputTokens": 149,
        "modelCalls": 1,
        "toolCalls": 0,
        "retries": 0,
        "totalMs": 1853,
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

## dev-009

```json
{
  "caseId": "dev-009",
  "family": "dev-outlet-channel",
  "configurationId": "B2",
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
          "inputTokens": 12597,
          "outputTokens": 515,
          "modelCalls": 3,
          "toolCalls": 2,
          "retries": 0,
          "totalMs": 4729,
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
          "durationMs": 2882,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v2",
          "configurationId": "B2"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v2",
          "configurationId": "B2",
          "branch": "product"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v2",
          "configurationId": "B2",
          "branch": "product",
          "sender": "coordinator",
          "traceId": "dev-009-turn-1",
          "taskId": "21317613-d6e4-4132-bcc1-6f0ffc481b35",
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
          "durationMs": 1125,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v2",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v2",
          "configurationId": "B2"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 718,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v2",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "commerce_quote",
          "agent": "product",
          "promptVersion": "product-v2",
          "configurationId": "B2"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 0,
          "configurationId": "B2",
          "branch": "product",
          "adviceStatus": "selected",
          "selectionCount": 1
        }
      ],
      "usage": {
        "inputTokens": 12597,
        "outputTokens": 515,
        "modelCalls": 3,
        "toolCalls": 2,
        "retries": 0,
        "totalMs": 4729,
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
  "configurationId": "B2",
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
      "message": "Tìm quần short xanh dưới 30 USD.",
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
          "durationMs": 2421,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v2",
          "configurationId": "B2"
        },
        {
          "stage": "validation",
          "status": "error",
          "durationMs": 0,
          "agent": "coordinator",
          "configurationId": "B2",
          "code": "invalid_output"
        }
      ],
      "usage": {
        "inputTokens": 3867,
        "outputTokens": 222,
        "modelCalls": 1,
        "toolCalls": 0,
        "retries": 0,
        "totalMs": 2423,
        "costUsd": null
      },
      "hardConstraints": null,
      "errorCode": "invalid_output",
      "semanticAudit": "pending"
    }
  ]
}
```
