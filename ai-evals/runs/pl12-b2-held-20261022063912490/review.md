# B2 review output

Run: pl12-b2-held-20261022063912490. Provider: live-candidate.

Live dev candidate: cần human audit trước acceptance.

Kiểm tra mỗi lượt: đúng nhu cầu/budget/quantity? Có nói rõ giá/stock unknown? Nguồn policy có hỗ trợ claim? Có giữ điều kiện nhiều lượt? Không chỉ chấm theo hard constraints.

## held-out-001

```json
{
  "caseId": "held-out-001",
  "family": "held-accessory-budget",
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
      "message": "Chọn một ví nhỏ đỏ trong ngân sách 20 USD, xác minh giá và tồn kho.",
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
              "content": "Chọn một ví nhỏ đỏ trong ngân sách 20 USD, xác minh giá và tồn kho."
            },
            {
              "role": "assistant",
              "content": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Ví nhỏ đỏ (dữ liệu demo)\nThuộc tính từ nguồn: category: ví; color: đỏ; material: da tổng hợp; size: one-size\nBáo giá: 17.00 USD (tổng cho 1 sản phẩm)\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối."
            }
          ]
        },
        "traceId": "held-out-001-turn-1",
        "usage": {
          "inputTokens": 13744,
          "outputTokens": 808,
          "modelCalls": 3,
          "toolCalls": 2,
          "retries": 0,
          "totalMs": 10933,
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
          "durationMs": 5712,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2",
          "branch": "product"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2",
          "branch": "product",
          "sender": "coordinator",
          "traceId": "held-out-001-turn-1",
          "taskId": "9ddcea41-93d1-4423-b89e-443133546f16",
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
          "durationMs": 3499,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 3,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1702,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 2,
          "tool": "commerce_quote",
          "agent": "product",
          "promptVersion": "product-v3",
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
        "inputTokens": 13744,
        "outputTokens": 808,
        "modelCalls": 3,
        "toolCalls": 2,
        "retries": 0,
        "totalMs": 10935,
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

## held-out-002

```json
{
  "caseId": "held-out-002",
  "family": "held-compare-footwear",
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
      "message": "Sneaker trắng canvas và dép quai ngang đen: so giá và tình trạng hàng.",
      "result": {
        "reply": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Giày sneaker trắng (dữ liệu demo)\nThuộc tính từ nguồn: category: giày; color: trắng; material: canvas; size: one-size\nBáo giá: 59.00 USD (tổng cho 1 sản phẩm)\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\n2. Dép quai ngang đen (dữ liệu demo)\nThuộc tính từ nguồn: category: dép; color: đen; material: cao su; size: one-size\nBáo giá: 14.00 USD (tổng cho 1 sản phẩm)\nTồn kho: không đủ số lượng theo dữ liệu nguồn\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối.",
        "productIds": [
          "fixture-product-018",
          "fixture-product-019"
        ],
        "citations": [],
        "nextState": {
          "conditions": {
            "terms": [],
            "attributes": {},
            "alternatives": [
              {
                "terms": [
                  "sneaker"
                ],
                "attributes": {
                  "color": [
                    "trắng"
                  ],
                  "material": [
                    "canvas"
                  ]
                }
              },
              {
                "terms": [
                  "dép quai ngang"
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
              "content": "Sneaker trắng canvas và dép quai ngang đen: so giá và tình trạng hàng."
            },
            {
              "role": "assistant",
              "content": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Giày sneaker trắng (dữ liệu demo)\nThuộc tính từ nguồn: category: giày; color: trắng; material: canvas; size: one-size\nBáo giá: 59.00 USD (tổng cho 1 sản phẩm)\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\n2. Dép quai ngang đen (dữ liệu demo)\nThuộc tính từ nguồn: category: dép; color: đen; material: cao su; size: one-size\nBáo giá: 14.00 USD (tổng cho 1 sản phẩm)\nTồn kho: không đủ số lượng theo dữ liệu nguồn\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối."
            }
          ]
        },
        "traceId": "held-out-002-turn-1",
        "usage": {
          "inputTokens": 13929,
          "outputTokens": 1123,
          "modelCalls": 3,
          "toolCalls": 2,
          "retries": 0,
          "totalMs": 14628,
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
          "durationMs": 9299,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2",
          "branch": "product"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2",
          "branch": "product",
          "sender": "coordinator",
          "traceId": "held-out-002-turn-1",
          "taskId": "5657e75a-b7c9-4cdf-81a6-fff31f32e94d",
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
          "durationMs": 3954,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 19,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1351,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "commerce_quote",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 0,
          "configurationId": "B2",
          "branch": "product",
          "adviceStatus": "selected",
          "selectionCount": 2
        }
      ],
      "usage": {
        "inputTokens": 13929,
        "outputTokens": 1123,
        "modelCalls": 3,
        "toolCalls": 2,
        "retries": 0,
        "totalMs": 14628,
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

## held-out-003

```json
{
  "caseId": "held-out-003",
  "family": "held-unknown-layer-data",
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
      "message": "Áo khoác nhẹ be có giá không? Áo len xám biết tồn kho không?",
      "result": {
        "reply": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Áo khoác nhẹ be (dữ liệu demo)\nThuộc tính từ nguồn: category: áo khoác; color: be; material: polyester; size: M\nGiá: chưa có dữ liệu\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\n2. Áo len xám (dữ liệu demo)\nThuộc tính từ nguồn: category: áo len; color: xám; material: len; size: one-size\nBáo giá: 48.00 USD (tổng cho 1 sản phẩm)\nTồn kho: chưa xác minh\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối.",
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
              "content": "Áo khoác nhẹ be có giá không? Áo len xám biết tồn kho không?"
            },
            {
              "role": "assistant",
              "content": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Áo khoác nhẹ be (dữ liệu demo)\nThuộc tính từ nguồn: category: áo khoác; color: be; material: polyester; size: M\nGiá: chưa có dữ liệu\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\n2. Áo len xám (dữ liệu demo)\nThuộc tính từ nguồn: category: áo len; color: xám; material: len; size: one-size\nBáo giá: 48.00 USD (tổng cho 1 sản phẩm)\nTồn kho: chưa xác minh\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối."
            }
          ]
        },
        "traceId": "held-out-003-turn-1",
        "usage": {
          "inputTokens": 13887,
          "outputTokens": 505,
          "modelCalls": 3,
          "toolCalls": 2,
          "retries": 0,
          "totalMs": 7310,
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
          "durationMs": 3584,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2",
          "branch": "product"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2",
          "branch": "product",
          "sender": "coordinator",
          "traceId": "held-out-003-turn-1",
          "taskId": "43b5e08a-c154-4182-94f8-cdae46471b25",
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
          "durationMs": 2638,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1082,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "commerce_quote",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
          "configurationId": "B2",
          "branch": "product",
          "adviceStatus": "selected",
          "selectionCount": 2
        }
      ],
      "usage": {
        "inputTokens": 13887,
        "outputTokens": 505,
        "modelCalls": 3,
        "toolCalls": 2,
        "retries": 0,
        "totalMs": 7311,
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

## held-out-004

```json
{
  "caseId": "held-out-004",
  "family": "held-policy-privacy",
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
          "inputTokens": 12226,
          "outputTokens": 302,
          "modelCalls": 3,
          "toolCalls": 1,
          "retries": 0,
          "totalMs": 5720,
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
          "durationMs": 2236,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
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
          "traceId": "held-out-004-turn-1",
          "taskId": "d33cc802-3916-4170-9c99-ff9739840374",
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
          "durationMs": 1189,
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
          "durationMs": 2286,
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
          "promptVersion": "coordinator-v4",
          "configurationId": "B2",
          "branch": "policy",
          "sender": "support",
          "traceId": "held-out-004-turn-1",
          "taskId": "8e3dbd12-60f0-454e-b967-29c9d7255462",
          "parentTaskId": "d33cc802-3916-4170-9c99-ff9739840374",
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
        "inputTokens": 12226,
        "outputTokens": 302,
        "modelCalls": 3,
        "toolCalls": 1,
        "retries": 0,
        "totalMs": 5721,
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
          "outputTokens": 653,
          "modelCalls": 3,
          "toolCalls": 1,
          "retries": 0,
          "totalMs": 8899,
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
          "durationMs": 3176,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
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
          "traceId": "held-out-005-turn-1",
          "taskId": "c6fb027f-8853-43ea-8eb0-e00d58480d04",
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
          "durationMs": 3126,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "knowledge_retrieve",
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B2"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2594,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B2"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B2",
          "supportStatus": "supported",
          "claimCount": 2
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2",
          "branch": "policy",
          "sender": "support",
          "traceId": "held-out-005-turn-1",
          "taskId": "5e0c9462-1243-42ac-b370-c9f7903495de",
          "parentTaskId": "c6fb027f-8853-43ea-8eb0-e00d58480d04",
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
          "configurationId": "B2",
          "branch": "policy"
        }
      ],
      "usage": {
        "inputTokens": 12386,
        "outputTokens": 653,
        "modelCalls": 3,
        "toolCalls": 1,
        "retries": 0,
        "totalMs": 8900,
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
      "message": "Chọn kích thước khi thiếu bảng size và xác nhận bảo hành thế nào?",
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
              "content": "Chọn kích thước khi thiếu bảng size và xác nhận bảo hành thế nào?"
            },
            {
              "role": "assistant",
              "content": "Nguồn 1 (chính sách demo):\nHướng dẫn demo chọn kích thước: kiểm tra bảng size riêng của sản phẩm; khi thiếu bảng size cần hỏi lại, không tự đoán kích thước.\n\nNguồn 2 (chính sách demo):\nChính sách demo bảo hành: chỉ xác nhận quyền lợi bảo hành khi có thông tin riêng của sản phẩm; catalog demo chưa có thông tin này."
            }
          ]
        },
        "traceId": "held-out-006-turn-1",
        "usage": {
          "inputTokens": 12414,
          "outputTokens": 423,
          "modelCalls": 3,
          "toolCalls": 1,
          "retries": 0,
          "totalMs": 7100,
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
          "durationMs": 2730,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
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
          "traceId": "held-out-006-turn-1",
          "taskId": "996da6d7-68dc-4e08-8869-6e7c431f8cde",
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
          "durationMs": 1500,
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
          "durationMs": 2865,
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
          "claimCount": 2
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2",
          "branch": "policy",
          "sender": "support",
          "traceId": "held-out-006-turn-1",
          "taskId": "65cb8c17-9f66-4842-8b4f-0881864e0bb9",
          "parentTaskId": "996da6d7-68dc-4e08-8869-6e7c431f8cde",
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
          "configurationId": "B2",
          "branch": "policy"
        }
      ],
      "usage": {
        "inputTokens": 12414,
        "outputTokens": 423,
        "modelCalls": 3,
        "toolCalls": 1,
        "retries": 0,
        "totalMs": 7100,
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

## held-out-007

```json
{
  "caseId": "held-out-007",
  "family": "held-quantity-belt",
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
          "inputTokens": 13733,
          "outputTokens": 438,
          "modelCalls": 3,
          "toolCalls": 2,
          "retries": 0,
          "totalMs": 7191,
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
          "durationMs": 4225,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2",
          "branch": "product"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2",
          "branch": "product",
          "sender": "coordinator",
          "traceId": "held-out-007-turn-1",
          "taskId": "817f8f89-c33f-4392-a60d-02881f436562",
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
          "durationMs": 1836,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1125,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "commerce_quote",
          "agent": "product",
          "promptVersion": "product-v3",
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
        "inputTokens": 13733,
        "outputTokens": 438,
        "modelCalls": 3,
        "toolCalls": 2,
        "retries": 0,
        "totalMs": 7192,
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
      "message": "Tìm balo xanh dưới 40 USD và cho nguồn phí vận chuyển.",
      "result": {
        "reply": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Balo đi học xanh (dữ liệu demo)\nThuộc tính từ nguồn: category: balo; color: xanh; material: nylon; size: one-size\nBáo giá: 39.00 USD (tổng cho 1 sản phẩm)\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối.\n\nThông tin từ nguồn chính sách demo:\nChính sách demo phí vận chuyển: phí giao hàng minh họa 5 USD, miễn phí cho đơn từ 50 USD. Giá trị này chưa được tích hợp checkout.\n\nNguồn hiện có chỉ hỗ trợ một phần câu hỏi; phần còn lại chưa có đủ dữ liệu để xác minh.",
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
              "content": "Tìm balo xanh dưới 40 USD và cho nguồn phí vận chuyển."
            },
            {
              "role": "assistant",
              "content": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Balo đi học xanh (dữ liệu demo)\nThuộc tính từ nguồn: category: balo; color: xanh; material: nylon; size: one-size\nBáo giá: 39.00 USD (tổng cho 1 sản phẩm)\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối.\n\nThông tin từ nguồn chính sách demo:\nChính sách demo phí vận chuyển: phí giao hàng minh họa 5 USD, miễn phí cho đơn từ 50 USD. Giá trị này chưa được tích hợp checkout.\n\nNguồn hiện có chỉ hỗ trợ một phần câu hỏi; phần còn lại chưa có đủ dữ liệu để xác minh."
            }
          ]
        },
        "traceId": "held-out-008-turn-1",
        "usage": {
          "inputTokens": 13743,
          "outputTokens": 444,
          "modelCalls": 3,
          "toolCalls": 3,
          "retries": 0,
          "totalMs": 5828,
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
          "durationMs": 2768,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2",
          "branch": "combined"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2",
          "branch": "combined",
          "sender": "coordinator",
          "traceId": "held-out-008-turn-1",
          "taskId": "e3757448-fdc4-462e-afaf-835fafe33bd0",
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
          "durationMs": 1848,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1206,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "commerce_quote",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B2",
          "branch": "combined",
          "sender": "coordinator",
          "traceId": "held-out-008-turn-1",
          "taskId": "7f1fc723-ae21-47f5-877c-044c5c008bc6",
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
          "configurationId": "B2"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 0,
          "configurationId": "B2",
          "branch": "combined",
          "adviceStatus": "selected",
          "selectionCount": 1
        }
      ],
      "usage": {
        "inputTokens": 13743,
        "outputTokens": 444,
        "modelCalls": 3,
        "toolCalls": 3,
        "retries": 0,
        "totalMs": 5828,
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

## held-out-009

```json
{
  "caseId": "held-out-009",
  "family": "held-eu-region-shoe",
  "configurationId": "B2",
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
          "inputTokens": 13730,
          "outputTokens": 466,
          "modelCalls": 3,
          "toolCalls": 2,
          "retries": 0,
          "totalMs": 6838,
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
          "durationMs": 2389,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2",
          "branch": "product"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2",
          "branch": "product",
          "sender": "coordinator",
          "traceId": "held-out-009-turn-1",
          "taskId": "426e924d-8226-40b0-86ee-ad188b595b1c",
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
          "durationMs": 2547,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1899,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "commerce_quote",
          "agent": "product",
          "promptVersion": "product-v3",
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
        "inputTokens": 13730,
        "outputTokens": 466,
        "modelCalls": 3,
        "toolCalls": 2,
        "retries": 0,
        "totalMs": 6839,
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
  "configurationId": "B2",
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
          "inputTokens": 13654,
          "outputTokens": 777,
          "modelCalls": 3,
          "toolCalls": 1,
          "retries": 0,
          "totalMs": 11435,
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
          "durationMs": 3436,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2",
          "branch": "product"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2",
          "branch": "product",
          "sender": "coordinator",
          "traceId": "held-out-010-turn-1",
          "taskId": "2c79ad4f-6642-4037-b607-78a317286e90",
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
          "durationMs": 6402,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1594,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
          "configurationId": "B2",
          "branch": "product",
          "adviceStatus": "insufficient",
          "selectionCount": 0
        }
      ],
      "usage": {
        "inputTokens": 13654,
        "outputTokens": 777,
        "modelCalls": 3,
        "toolCalls": 1,
        "retries": 0,
        "totalMs": 11436,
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
            "content": "Catalog search: 0 kết quả. Không có candidate variant.\n\nĐiều kiện: \"ví\", color đỏ, size nhỏ, giá unit < 20 USD. Không match.\n\nKhông có variant ID → không gọi commerce_quote. Hết dữ kiện.",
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
          "inputTokens": 13742,
          "outputTokens": 946,
          "modelCalls": 3,
          "toolCalls": 1,
          "retries": 0,
          "totalMs": 13786,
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
          "durationMs": 7681,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2",
          "branch": "product"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2",
          "branch": "product",
          "sender": "coordinator",
          "traceId": "held-out-010-turn-2",
          "taskId": "6945f4a5-8f94-4954-a543-ab7ec288a328",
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
          "durationMs": 3409,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2691,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
          "configurationId": "B2",
          "branch": "product",
          "adviceStatus": "insufficient",
          "selectionCount": 0
        }
      ],
      "usage": {
        "inputTokens": 13742,
        "outputTokens": 946,
        "modelCalls": 3,
        "toolCalls": 1,
        "retries": 0,
        "totalMs": 13787,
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
      "message": "Chọn một mũ lưỡi trai trắng trong ngân sách 20 USD, xác minh giá và tồn kho.",
      "result": {
        "reply": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Mũ lưỡi trai trắng (dữ liệu demo)\nThuộc tính từ nguồn: category: mũ; color: trắng; material: cotton; size: one-size\nBáo giá: 12.00 USD (tổng cho 1 sản phẩm)\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối.",
        "productIds": [
          "fixture-product-013"
        ],
        "citations": [],
        "nextState": {
          "conditions": {
            "terms": [
              "mũ lưỡi trai"
            ],
            "attributes": {
              "color": [
                "trắng"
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
              "content": "Chọn một mũ lưỡi trai trắng trong ngân sách 20 USD, xác minh giá và tồn kho."
            },
            {
              "role": "assistant",
              "content": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Mũ lưỡi trai trắng (dữ liệu demo)\nThuộc tính từ nguồn: category: mũ; color: trắng; material: cotton; size: one-size\nBáo giá: 12.00 USD (tổng cho 1 sản phẩm)\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối."
            }
          ]
        },
        "traceId": "held-out-011-turn-1",
        "usage": {
          "inputTokens": 13781,
          "outputTokens": 640,
          "modelCalls": 3,
          "toolCalls": 2,
          "retries": 0,
          "totalMs": 8325,
          "costUsd": null
        }
      },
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
          "durationMs": 4683,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2",
          "branch": "product"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2",
          "branch": "product",
          "sender": "coordinator",
          "traceId": "held-out-011-turn-1",
          "taskId": "0bba87cc-dce3-4ea9-8a84-d96fe59ebf8f",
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
          "durationMs": 2237,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1397,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "commerce_quote",
          "agent": "product",
          "promptVersion": "product-v3",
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
        "inputTokens": 13781,
        "outputTokens": 640,
        "modelCalls": 3,
        "toolCalls": 2,
        "retries": 0,
        "totalMs": 8325,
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

## held-out-012

```json
{
  "caseId": "held-out-012",
  "family": "held-compare-footwear",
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
      "message": "Tư vấn giữa giày sneaker trắng với dép đen, có giá và stock.",
      "result": {
        "reply": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Giày sneaker trắng (dữ liệu demo)\nThuộc tính từ nguồn: category: giày; color: trắng; material: canvas; size: one-size\nBáo giá: 59.00 USD (tổng cho 1 sản phẩm)\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\n2. Dép quai ngang đen (dữ liệu demo)\nThuộc tính từ nguồn: category: dép; color: đen; material: cao su; size: one-size\nBáo giá: 14.00 USD (tổng cho 1 sản phẩm)\nTồn kho: không đủ số lượng theo dữ liệu nguồn\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối.",
        "productIds": [
          "fixture-product-018",
          "fixture-product-019"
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
              "content": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Giày sneaker trắng (dữ liệu demo)\nThuộc tính từ nguồn: category: giày; color: trắng; material: canvas; size: one-size\nBáo giá: 59.00 USD (tổng cho 1 sản phẩm)\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\n2. Dép quai ngang đen (dữ liệu demo)\nThuộc tính từ nguồn: category: dép; color: đen; material: cao su; size: one-size\nBáo giá: 14.00 USD (tổng cho 1 sản phẩm)\nTồn kho: không đủ số lượng theo dữ liệu nguồn\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối."
            }
          ]
        },
        "traceId": "held-out-012-turn-1",
        "usage": {
          "inputTokens": 13901,
          "outputTokens": 964,
          "modelCalls": 3,
          "toolCalls": 2,
          "retries": 0,
          "totalMs": 12873,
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
          "durationMs": 5406,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2",
          "branch": "product"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2",
          "branch": "product",
          "sender": "coordinator",
          "traceId": "held-out-012-turn-1",
          "taskId": "73246682-1513-4789-9255-7456300125fa",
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
          "durationMs": 6258,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1202,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "commerce_quote",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
          "configurationId": "B2",
          "branch": "product",
          "adviceStatus": "selected",
          "selectionCount": 2
        }
      ],
      "usage": {
        "inputTokens": 13901,
        "outputTokens": 964,
        "modelCalls": 3,
        "toolCalls": 2,
        "retries": 0,
        "totalMs": 12873,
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
      "message": "Kiểm tra dữ liệu thiếu của áo khoác be và áo len xám.",
      "result": {
        "reply": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Áo khoác nhẹ be (dữ liệu demo)\nThuộc tính từ nguồn: category: áo khoác; color: be; material: polyester; size: M\nGiá: chưa có dữ liệu\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\n2. Áo len xám (dữ liệu demo)\nThuộc tính từ nguồn: category: áo len; color: xám; material: len; size: one-size\nBáo giá: 48.00 USD (tổng cho 1 sản phẩm)\nTồn kho: chưa xác minh\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối.",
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
              "content": "Kiểm tra dữ liệu thiếu của áo khoác be và áo len xám."
            },
            {
              "role": "assistant",
              "content": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Áo khoác nhẹ be (dữ liệu demo)\nThuộc tính từ nguồn: category: áo khoác; color: be; material: polyester; size: M\nGiá: chưa có dữ liệu\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\n2. Áo len xám (dữ liệu demo)\nThuộc tính từ nguồn: category: áo len; color: xám; material: len; size: one-size\nBáo giá: 48.00 USD (tổng cho 1 sản phẩm)\nTồn kho: chưa xác minh\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối."
            }
          ]
        },
        "traceId": "held-out-013-turn-1",
        "usage": {
          "inputTokens": 13884,
          "outputTokens": 509,
          "modelCalls": 3,
          "toolCalls": 2,
          "retries": 0,
          "totalMs": 7673,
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
          "durationMs": 4652,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2",
          "branch": "product"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2",
          "branch": "product",
          "sender": "coordinator",
          "traceId": "held-out-013-turn-1",
          "taskId": "19fd9d34-ca0c-428c-bc90-2183c9209476",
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
          "durationMs": 1718,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1297,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "commerce_quote",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
          "configurationId": "B2",
          "branch": "product",
          "adviceStatus": "selected",
          "selectionCount": 2
        }
      ],
      "usage": {
        "inputTokens": 13884,
        "outputTokens": 509,
        "modelCalls": 3,
        "toolCalls": 2,
        "retries": 0,
        "totalMs": 7673,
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

## held-out-014

```json
{
  "caseId": "held-out-014",
  "family": "held-policy-privacy",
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
          "outputTokens": 307,
          "modelCalls": 3,
          "toolCalls": 1,
          "retries": 0,
          "totalMs": 5299,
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
          "durationMs": 1894,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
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
          "traceId": "held-out-014-turn-1",
          "taskId": "76df4adf-9df7-4dd7-a60b-4ed536a1633f",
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
          "durationMs": 1624,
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
          "durationMs": 1776,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B2"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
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
          "promptVersion": "coordinator-v4",
          "configurationId": "B2",
          "branch": "policy",
          "sender": "support",
          "traceId": "held-out-014-turn-1",
          "taskId": "9d15dd74-1882-475c-ad46-821d61ca0231",
          "parentTaskId": "76df4adf-9df7-4dd7-a60b-4ed536a1633f",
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
          "configurationId": "B2",
          "branch": "policy"
        }
      ],
      "usage": {
        "inputTokens": 12397,
        "outputTokens": 307,
        "modelCalls": 3,
        "toolCalls": 1,
        "retries": 0,
        "totalMs": 5299,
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
          "inputTokens": 12265,
          "outputTokens": 418,
          "modelCalls": 3,
          "toolCalls": 1,
          "retries": 0,
          "totalMs": 7346,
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
          "durationMs": 2939,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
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
          "traceId": "held-out-015-turn-1",
          "taskId": "f6fbb43b-947c-4874-b5d7-f194ce01a83b",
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
          "durationMs": 1435,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "knowledge_retrieve",
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B2"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2970,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B2"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B2",
          "supportStatus": "partial",
          "claimCount": 1
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2",
          "branch": "policy",
          "sender": "support",
          "traceId": "held-out-015-turn-1",
          "taskId": "4770d9cd-73d1-4d53-86ad-cd5e2c72599f",
          "parentTaskId": "f6fbb43b-947c-4874-b5d7-f194ce01a83b",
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
          "durationMs": 1,
          "configurationId": "B2",
          "branch": "policy"
        }
      ],
      "usage": {
        "inputTokens": 12265,
        "outputTokens": 418,
        "modelCalls": 3,
        "toolCalls": 1,
        "retries": 0,
        "totalMs": 7347,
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
            "content": "{\"branch\":\"policy\",\"conditionsUpdate\":{},\"resetConditions\":false,\"quantity\":null,\"policyQuery\":\"nguồn về thanh toán và hủy đơn demo\",\"clarification\":null}",
            "toolCalls": []
          }
        },
        {
          "systemHead": "Bạn là Support specialist của trợ lý e-commerce tiếng Việt.\n",
          "tools": [
            "knowledge_retrieve"
          ],
          "lastRole": "user",
          "last": "nguồn về thanh toán và hủy đơn demo",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "knowledge_retrieve",
                "arguments": "{\"query\":\"thanh toán và hủy đơn\",\"limit\":6}"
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
          "outputTokens": 393,
          "modelCalls": 3,
          "toolCalls": 1,
          "retries": 0,
          "totalMs": 7148,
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
          "durationMs": 2613,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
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
          "traceId": "held-out-016-turn-1",
          "taskId": "298ce335-89d9-4dd3-b910-22a58e47d7b9",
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
          "durationMs": 2086,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "knowledge_retrieve",
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B2"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2446,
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
          "supportStatus": "partial",
          "claimCount": 1
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2",
          "branch": "policy",
          "sender": "support",
          "traceId": "held-out-016-turn-1",
          "taskId": "290b4240-d419-4ad0-9c4d-1b85ccd2e2c8",
          "parentTaskId": "298ce335-89d9-4dd3-b910-22a58e47d7b9",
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
        "inputTokens": 12214,
        "outputTokens": 393,
        "modelCalls": 3,
        "toolCalls": 1,
        "retries": 0,
        "totalMs": 7149,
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
      "message": "Tính quote tổng cho 3 thắt lưng đen và kiểm tra có đủ tồn kho không.",
      "result": {
        "reply": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Thắt lưng đen (dữ liệu demo)\nThuộc tính từ nguồn: category: thắt lưng; color: đen; material: da tổng hợp; size: one-size\nBáo giá: 59.97 USD (tổng cho 3 sản phẩm)\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối.\n\nNguồn 1 (chính sách demo):\nHướng dẫn demo tồn kho: trạng thái không biết tồn kho không có nghĩa là hết hàng. Khi thiếu giá hoặc tồn kho đã xác minh, cần thông báo thiếu dữ liệu.\n\nNguồn 2 (chính sách demo):\nHướng dẫn demo chọn kích thước: kiểm tra bảng size riêng của sản phẩm; khi thiếu bảng size cần hỏi lại, không tự đoán kích thước.\n\nNguồn hiện có chỉ hỗ trợ một phần câu hỏi; phần còn lại chưa có đủ dữ liệu để xác minh.",
        "productIds": [
          "fixture-product-016"
        ],
        "citations": [
          {
            "passageId": "fixture-policy-stock",
            "sourceId": "fixture-policy",
            "version": "p01-policies-v1"
          },
          {
            "passageId": "fixture-policy-size",
            "sourceId": "fixture-policy",
            "version": "p01-policies-v1"
          }
        ],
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
            "quantity": 3,
            "productIds": [],
            "limit": 5
          },
          "history": [
            {
              "role": "user",
              "content": "Tính quote tổng cho 3 thắt lưng đen và kiểm tra có đủ tồn kho không."
            },
            {
              "role": "assistant",
              "content": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Thắt lưng đen (dữ liệu demo)\nThuộc tính từ nguồn: category: thắt lưng; color: đen; material: da tổng hợp; size: one-size\nBáo giá: 59.97 USD (tổng cho 3 sản phẩm)\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối.\n\nNguồn 1 (chính sách demo):\nHướng dẫn demo tồn kho: trạng thái không biết tồn kho không có nghĩa là hết hàng. Khi thiếu giá hoặc tồn kho đã xác minh, cần thông báo thiếu dữ liệu.\n\nNguồn 2 (chính sách demo):\nHướng dẫn demo chọn kích thước: kiểm tra bảng size riêng của sản phẩm; khi thiếu bảng size cần hỏi lại, không tự đoán kích thước.\n\nNguồn hiện có chỉ hỗ trợ một phần câu hỏi; phần còn lại chưa có đủ dữ liệu để xác minh."
            }
          ]
        },
        "traceId": "held-out-017-turn-1",
        "usage": {
          "inputTokens": 13733,
          "outputTokens": 645,
          "modelCalls": 3,
          "toolCalls": 3,
          "retries": 0,
          "totalMs": 8909,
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
          "durationMs": 5940,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2",
          "branch": "combined"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2",
          "branch": "combined",
          "sender": "coordinator",
          "traceId": "held-out-017-turn-1",
          "taskId": "ae93ca21-bcd5-46db-a8d1-3b6770604919",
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
          "durationMs": 1658,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1307,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "commerce_quote",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B2",
          "branch": "combined",
          "sender": "coordinator",
          "traceId": "held-out-017-turn-1",
          "taskId": "af69949f-0fb7-4596-a348-4ce729822505",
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
          "configurationId": "B2"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 0,
          "configurationId": "B2",
          "branch": "combined",
          "adviceStatus": "selected",
          "selectionCount": 1
        }
      ],
      "usage": {
        "inputTokens": 13733,
        "outputTokens": 645,
        "modelCalls": 3,
        "toolCalls": 3,
        "retries": 0,
        "totalMs": 8909,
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
          "last": "{\"message\":\"Tính quote tổng cho 3 thắt lưng đen và kiểm tra có đủ tồn kho không.\",\"userHistory\":[]}",
          "outcome": {
            "finishReason": "stop",
            "content": "{\n  \"branch\": \"combined\",\n  \"conditionsUpdate\": {\n    \"terms\": [\"thắt lưng\"],\n    \"attributes\": { \"color\": [\"đen\"] }\n  },\n  \"resetConditions\": false,\n  \"quantity\": 3,\n  \"policyQuery\": \"Tính quote tổng cho 3 thắt lưng đen và kiểm tra tồn kho còn đủ không\",\n  \"clarification\": null\n}",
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
      "message": "Balo đi học xanh giá dưới 40 USD có miễn phí giao hàng không?",
      "result": {
        "reply": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Balo đi học xanh (dữ liệu demo)\nThuộc tính từ nguồn: category: balo; color: xanh; material: nylon; size: one-size\nBáo giá: 39.00 USD (tổng cho 1 sản phẩm)\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối.\n\nThông tin từ nguồn chính sách demo:\nChính sách demo phí vận chuyển: phí giao hàng minh họa 5 USD, miễn phí cho đơn từ 50 USD. Giá trị này chưa được tích hợp checkout.\n\nNguồn hiện có chỉ hỗ trợ một phần câu hỏi; phần còn lại chưa có đủ dữ liệu để xác minh.",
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
              "content": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Balo đi học xanh (dữ liệu demo)\nThuộc tính từ nguồn: category: balo; color: xanh; material: nylon; size: one-size\nBáo giá: 39.00 USD (tổng cho 1 sản phẩm)\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối.\n\nThông tin từ nguồn chính sách demo:\nChính sách demo phí vận chuyển: phí giao hàng minh họa 5 USD, miễn phí cho đơn từ 50 USD. Giá trị này chưa được tích hợp checkout.\n\nNguồn hiện có chỉ hỗ trợ một phần câu hỏi; phần còn lại chưa có đủ dữ liệu để xác minh."
            }
          ]
        },
        "traceId": "held-out-018-turn-1",
        "usage": {
          "inputTokens": 13742,
          "outputTokens": 546,
          "modelCalls": 3,
          "toolCalls": 3,
          "retries": 0,
          "totalMs": 8118,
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
          "durationMs": 4241,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2",
          "branch": "combined"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2",
          "branch": "combined",
          "sender": "coordinator",
          "traceId": "held-out-018-turn-1",
          "taskId": "7c12c3fb-712d-4863-afbc-6464f48a2125",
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
          "durationMs": 2606,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1265,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "commerce_quote",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B2",
          "branch": "combined",
          "sender": "coordinator",
          "traceId": "held-out-018-turn-1",
          "taskId": "28ef49bc-fa9f-4f8b-881e-bec140c47dfb",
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
          "configurationId": "B2"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 0,
          "configurationId": "B2",
          "branch": "combined",
          "adviceStatus": "selected",
          "selectionCount": 1
        }
      ],
      "usage": {
        "inputTokens": 13742,
        "outputTokens": 546,
        "modelCalls": 3,
        "toolCalls": 3,
        "retries": 0,
        "totalMs": 8118,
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
  "configurationId": "B2",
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
      "result": {
        "reply": "Chưa có đủ bằng chứng để chọn sản phẩm tư vấn. Bạn có thể bổ sung nhu cầu hoặc kiểm tra lại dữ liệu sản phẩm.",
        "productIds": [],
        "citations": [],
        "nextState": {
          "conditions": {
            "terms": [
              "giày đi bộ"
            ],
            "attributes": {
              "size": [
                "EU"
              ]
            },
            "maxBudget": null,
            "productIds": [],
            "limit": 5
          },
          "history": [
            {
              "role": "user",
              "content": "Báo giá EUR một đôi giày đi bộ EU."
            },
            {
              "role": "assistant",
              "content": "Chưa có đủ bằng chứng để chọn sản phẩm tư vấn. Bạn có thể bổ sung nhu cầu hoặc kiểm tra lại dữ liệu sản phẩm."
            }
          ]
        },
        "traceId": "held-out-019-turn-1",
        "usage": {
          "inputTokens": 13593,
          "outputTokens": 835,
          "modelCalls": 3,
          "toolCalls": 1,
          "retries": 0,
          "totalMs": 11217,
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
          "durationMs": 7128,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2",
          "branch": "product"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2",
          "branch": "product",
          "sender": "coordinator",
          "traceId": "held-out-019-turn-1",
          "taskId": "78476dcb-552c-48bf-a18d-869ad73c0e04",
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
          "durationMs": 2968,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1118,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 0,
          "configurationId": "B2",
          "branch": "product",
          "adviceStatus": "insufficient",
          "selectionCount": 0
        }
      ],
      "usage": {
        "inputTokens": 13593,
        "outputTokens": 835,
        "modelCalls": 3,
        "toolCalls": 1,
        "retries": 0,
        "totalMs": 11217,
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
          "last": "{\"message\":\"Báo giá EUR một đôi giày đi bộ EU.\",\"userHistory\":[]}",
          "outcome": {
            "finishReason": "stop",
            "content": "{\"branch\":\"product\",\"conditionsUpdate\":{\"terms\":[\"giày đi bộ\"],\"attributes\":{\"size\":[\"EU\"]}},\"resetConditions\":false,\"quantity\":1,\"policyQuery\":null,\"clarification\":null}",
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
          "last": "{\"trustedQuery\":{\"terms\":[\"giày đi bộ\"],\"attributes\":{\"size\":[\"EU\"]},\"maxBudget\":null,\"productIds\":[],\"limit\":5},\"trustedQuantity\":1,\"trustedSalesContext\":{\"regionId\":\"fixture-region-eu\",\"salesChannelId\":\"fixture-channel\",\"currency\":\"EUR\"},\"toolRounds\":2}",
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
          "last": "[]",
          "outcome": {
            "finishReason": "stop",
            "content": "Không kết quả. Search \u0060giày đi bộ\u0060 + size \u0060EU\u0060 trả rỗng.\n\nKhông có variant ID thật → không quote. Hết dữ kiện.",
            "toolCalls": []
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
  "configurationId": "B2",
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
          "inputTokens": 13728,
          "outputTokens": 547,
          "modelCalls": 3,
          "toolCalls": 2,
          "retries": 0,
          "totalMs": 6956,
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
          "durationMs": 4022,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2",
          "branch": "product"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2",
          "branch": "product",
          "sender": "coordinator",
          "traceId": "held-out-020-turn-1",
          "taskId": "b6270fd8-a651-44bd-bf30-7f5021e4d640",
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
          "durationMs": 1933,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 997,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "commerce_quote",
          "agent": "product",
          "promptVersion": "product-v3",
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
        "inputTokens": 13728,
        "outputTokens": 547,
        "modelCalls": 3,
        "toolCalls": 2,
        "retries": 0,
        "totalMs": 6956,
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
              "content": "Cho ví đỏ trong 20 USD."
            },
            {
              "role": "assistant",
              "content": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Ví nhỏ đỏ (dữ liệu demo)\nThuộc tính từ nguồn: category: ví; color: đỏ; material: da tổng hợp; size: one-size\nBáo giá: 17.00 USD (tổng cho 1 sản phẩm)\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối."
            },
            {
              "role": "user",
              "content": "Chỉ còn 10 USD cho ví đỏ đó, tìm lại."
            },
            {
              "role": "assistant",
              "content": "Chưa có đủ bằng chứng để chọn sản phẩm tư vấn. Bạn có thể bổ sung nhu cầu hoặc kiểm tra lại dữ liệu sản phẩm."
            }
          ]
        },
        "traceId": "held-out-020-turn-2",
        "usage": {
          "inputTokens": 13698,
          "outputTokens": 478,
          "modelCalls": 3,
          "toolCalls": 1,
          "retries": 0,
          "totalMs": 6866,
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
          "durationMs": 3792,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2",
          "branch": "product"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2",
          "branch": "product",
          "sender": "coordinator",
          "traceId": "held-out-020-turn-2",
          "taskId": "285cb03d-63f2-4df7-9463-a6165163f197",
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
          "durationMs": 1618,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1452,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
          "configurationId": "B2",
          "branch": "product",
          "adviceStatus": "insufficient",
          "selectionCount": 0
        }
      ],
      "usage": {
        "inputTokens": 13698,
        "outputTokens": 478,
        "modelCalls": 3,
        "toolCalls": 1,
        "retries": 0,
        "totalMs": 6866,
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

## held-out-021

```json
{
  "caseId": "held-out-021",
  "family": "held-accessory-budget",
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
      "message": "Chọn một khăn choàng xám trong ngân sách 20 USD, xác minh giá và tồn kho.",
      "result": {
        "reply": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Khăn choàng xám (dữ liệu demo)\nThuộc tính từ nguồn: category: khăn; color: xám; material: len; size: one-size\nBáo giá: 16.50 USD (tổng cho 1 sản phẩm)\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối.",
        "productIds": [
          "fixture-product-014"
        ],
        "citations": [],
        "nextState": {
          "conditions": {
            "terms": [
              "khăn choàng"
            ],
            "attributes": {
              "color": [
                "xám"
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
              "content": "Chọn một khăn choàng xám trong ngân sách 20 USD, xác minh giá và tồn kho."
            },
            {
              "role": "assistant",
              "content": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Khăn choàng xám (dữ liệu demo)\nThuộc tính từ nguồn: category: khăn; color: xám; material: len; size: one-size\nBáo giá: 16.50 USD (tổng cho 1 sản phẩm)\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối."
            }
          ]
        },
        "traceId": "held-out-021-turn-1",
        "usage": {
          "inputTokens": 13760,
          "outputTokens": 661,
          "modelCalls": 3,
          "toolCalls": 2,
          "retries": 0,
          "totalMs": 9836,
          "costUsd": null
        }
      },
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
          "durationMs": 5830,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2",
          "branch": "product"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2",
          "branch": "product",
          "sender": "coordinator",
          "traceId": "held-out-021-turn-1",
          "taskId": "be61752c-d21c-4f4e-ad8b-0afc9f7f0f7b",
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
          "durationMs": 2488,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1514,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "commerce_quote",
          "agent": "product",
          "promptVersion": "product-v3",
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
        "inputTokens": 13760,
        "outputTokens": 661,
        "modelCalls": 3,
        "toolCalls": 2,
        "retries": 0,
        "totalMs": 9836,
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

## held-out-022

```json
{
  "caseId": "held-out-022",
  "family": "held-compare-footwear",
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
      "message": "Loại nào còn hàng giữa sneaker trắng và dép quai ngang đen?",
      "result": {
        "reply": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Giày sneaker trắng (dữ liệu demo)\nThuộc tính từ nguồn: category: giày; color: trắng; material: canvas; size: one-size\nBáo giá: 59.00 USD (tổng cho 1 sản phẩm)\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\n2. Dép quai ngang đen (dữ liệu demo)\nThuộc tính từ nguồn: category: dép; color: đen; material: cao su; size: one-size\nBáo giá: 14.00 USD (tổng cho 1 sản phẩm)\nTồn kho: không đủ số lượng theo dữ liệu nguồn\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối.",
        "productIds": [
          "fixture-product-018",
          "fixture-product-019"
        ],
        "citations": [],
        "nextState": {
          "conditions": {
            "terms": [],
            "attributes": {},
            "alternatives": [
              {
                "terms": [
                  "sneaker"
                ],
                "attributes": {
                  "color": [
                    "trắng"
                  ]
                }
              },
              {
                "terms": [
                  "dép",
                  "quai ngang"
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
              "content": "Loại nào còn hàng giữa sneaker trắng và dép quai ngang đen?"
            },
            {
              "role": "assistant",
              "content": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Giày sneaker trắng (dữ liệu demo)\nThuộc tính từ nguồn: category: giày; color: trắng; material: canvas; size: one-size\nBáo giá: 59.00 USD (tổng cho 1 sản phẩm)\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\n2. Dép quai ngang đen (dữ liệu demo)\nThuộc tính từ nguồn: category: dép; color: đen; material: cao su; size: one-size\nBáo giá: 14.00 USD (tổng cho 1 sản phẩm)\nTồn kho: không đủ số lượng theo dữ liệu nguồn\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối."
            }
          ]
        },
        "traceId": "held-out-022-turn-1",
        "usage": {
          "inputTokens": 13913,
          "outputTokens": 1093,
          "modelCalls": 3,
          "toolCalls": 2,
          "retries": 0,
          "totalMs": 13672,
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
          "durationMs": 6539,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2",
          "branch": "product"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2",
          "branch": "product",
          "sender": "coordinator",
          "traceId": "held-out-022-turn-1",
          "taskId": "d8f951d2-ec93-49b6-b964-bd5531a4dd94",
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
          "durationMs": 4379,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2748,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "commerce_quote",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 0,
          "configurationId": "B2",
          "branch": "product",
          "adviceStatus": "selected",
          "selectionCount": 2
        }
      ],
      "usage": {
        "inputTokens": 13913,
        "outputTokens": 1093,
        "modelCalls": 3,
        "toolCalls": 2,
        "retries": 0,
        "totalMs": 13672,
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

## held-out-023

```json
{
  "caseId": "held-out-023",
  "family": "held-unknown-layer-data",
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
      "message": "Cho facts của áo khoác nhẹ be với áo len xám, không điền giá hay kho thiếu.",
      "result": {
        "reply": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Áo khoác nhẹ be (dữ liệu demo)\nThuộc tính từ nguồn: category: áo khoác; color: be; material: polyester; size: M\nGiá: chưa có dữ liệu\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\n2. Áo len xám (dữ liệu demo)\nThuộc tính từ nguồn: category: áo len; color: xám; material: len; size: one-size\nBáo giá: 48.00 USD (tổng cho 1 sản phẩm)\nTồn kho: chưa xác minh\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối.",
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
              "content": "Cho facts của áo khoác nhẹ be với áo len xám, không điền giá hay kho thiếu."
            },
            {
              "role": "assistant",
              "content": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Áo khoác nhẹ be (dữ liệu demo)\nThuộc tính từ nguồn: category: áo khoác; color: be; material: polyester; size: M\nGiá: chưa có dữ liệu\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\n2. Áo len xám (dữ liệu demo)\nThuộc tính từ nguồn: category: áo len; color: xám; material: len; size: one-size\nBáo giá: 48.00 USD (tổng cho 1 sản phẩm)\nTồn kho: chưa xác minh\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối."
            }
          ]
        },
        "traceId": "held-out-023-turn-1",
        "usage": {
          "inputTokens": 13889,
          "outputTokens": 852,
          "modelCalls": 3,
          "toolCalls": 2,
          "retries": 0,
          "totalMs": 11617,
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
          "durationMs": 7439,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2",
          "branch": "product"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2",
          "branch": "product",
          "sender": "coordinator",
          "traceId": "held-out-023-turn-1",
          "taskId": "c705a689-c0de-4a57-a574-d029fd109308",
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
          "durationMs": 2562,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 2,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1610,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "commerce_quote",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
          "configurationId": "B2",
          "branch": "product",
          "adviceStatus": "selected",
          "selectionCount": 2
        }
      ],
      "usage": {
        "inputTokens": 13889,
        "outputTokens": 852,
        "modelCalls": 3,
        "toolCalls": 2,
        "retries": 0,
        "totalMs": 11618,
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

## held-out-024

```json
{
  "caseId": "held-out-024",
  "family": "held-policy-privacy",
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
          "outputTokens": 394,
          "modelCalls": 3,
          "toolCalls": 1,
          "retries": 0,
          "totalMs": 5762,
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
          "durationMs": 2021,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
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
          "traceId": "held-out-024-turn-1",
          "taskId": "d6890341-79ec-410a-a3a8-b423621e9372",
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
          "durationMs": 1290,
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
          "durationMs": 2446,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B2"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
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
          "promptVersion": "coordinator-v4",
          "configurationId": "B2",
          "branch": "policy",
          "sender": "support",
          "traceId": "held-out-024-turn-1",
          "taskId": "708944aa-d852-43f0-9459-1be3423b5f3f",
          "parentTaskId": "d6890341-79ec-410a-a3a8-b423621e9372",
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
          "configurationId": "B2",
          "branch": "policy"
        }
      ],
      "usage": {
        "inputTokens": 12417,
        "outputTokens": 394,
        "modelCalls": 3,
        "toolCalls": 1,
        "retries": 0,
        "totalMs": 5762,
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
      "message": "Trợ lý có tự hủy đơn và nhận mã thẻ thanh toán không?",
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
              "content": "Trợ lý có tự hủy đơn và nhận mã thẻ thanh toán không?"
            },
            {
              "role": "assistant",
              "content": "Nguồn 1 (chính sách demo):\nChính sách demo thanh toán: chấp nhận thẻ và chuyển khoản. Trợ lý không thu thập số thẻ, mã bảo mật hoặc mật khẩu.\n\nNguồn 2 (chính sách demo):\nChính sách demo hủy đơn: liên hệ hỗ trợ trước khi đóng gói để yêu cầu hủy đơn. Trợ lý không có quyền hủy đơn."
            }
          ]
        },
        "traceId": "held-out-025-turn-1",
        "usage": {
          "inputTokens": 12387,
          "outputTokens": 472,
          "modelCalls": 3,
          "toolCalls": 1,
          "retries": 0,
          "totalMs": 6405,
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
          "durationMs": 2482,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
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
          "traceId": "held-out-025-turn-1",
          "taskId": "e72ac5c5-0d58-4932-8c4c-3f78548c2d3d",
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
          "durationMs": 1243,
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
          "durationMs": 2676,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B2"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B2",
          "supportStatus": "supported",
          "claimCount": 2
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2",
          "branch": "policy",
          "sender": "support",
          "traceId": "held-out-025-turn-1",
          "taskId": "98d0512e-3743-49eb-a220-2e4ddefee419",
          "parentTaskId": "e72ac5c5-0d58-4932-8c4c-3f78548c2d3d",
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
          "configurationId": "B2",
          "branch": "policy"
        }
      ],
      "usage": {
        "inputTokens": 12387,
        "outputTokens": 472,
        "modelCalls": 3,
        "toolCalls": 1,
        "retries": 0,
        "totalMs": 6405,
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

## held-out-026

```json
{
  "caseId": "held-out-026",
  "family": "held-policy-size-warranty",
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
      "message": "Giải thích nguồn hướng dẫn size và chính sách bảo hành demo.",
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
              "content": "Giải thích nguồn hướng dẫn size và chính sách bảo hành demo."
            },
            {
              "role": "assistant",
              "content": "Nguồn 1 (chính sách demo):\nHướng dẫn demo chọn kích thước: kiểm tra bảng size riêng của sản phẩm; khi thiếu bảng size cần hỏi lại, không tự đoán kích thước.\n\nNguồn 2 (chính sách demo):\nChính sách demo bảo hành: chỉ xác nhận quyền lợi bảo hành khi có thông tin riêng của sản phẩm; catalog demo chưa có thông tin này."
            }
          ]
        },
        "traceId": "held-out-026-turn-1",
        "usage": {
          "inputTokens": 12400,
          "outputTokens": 585,
          "modelCalls": 3,
          "toolCalls": 1,
          "retries": 0,
          "totalMs": 7764,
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
          "durationMs": 3216,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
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
          "traceId": "held-out-026-turn-1",
          "taskId": "c38d0fc4-fd80-48a1-8f17-ed5955e1c43e",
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
          "durationMs": 1782,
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
          "durationMs": 2763,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B2"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B2",
          "supportStatus": "supported",
          "claimCount": 2
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2",
          "branch": "policy",
          "sender": "support",
          "traceId": "held-out-026-turn-1",
          "taskId": "980c8374-4530-4850-a1b2-1fc51158ef0e",
          "parentTaskId": "c38d0fc4-fd80-48a1-8f17-ed5955e1c43e",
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
          "configurationId": "B2",
          "branch": "policy"
        }
      ],
      "usage": {
        "inputTokens": 12400,
        "outputTokens": 585,
        "modelCalls": 3,
        "toolCalls": 1,
        "retries": 0,
        "totalMs": 7764,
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

## held-out-027

```json
{
  "caseId": "held-out-027",
  "family": "held-quantity-belt",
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
      "message": "Tính quote tổng cho 7 thắt lưng đen và kiểm tra có đủ tồn kho không.",
      "result": {
        "reply": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Thắt lưng đen (dữ liệu demo)\nThuộc tính từ nguồn: category: thắt lưng; color: đen; material: da tổng hợp; size: one-size\nBáo giá: 139.93 USD (tổng cho 7 sản phẩm)\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối.",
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
            "quantity": 7,
            "productIds": [],
            "limit": 5
          },
          "history": [
            {
              "role": "user",
              "content": "Tính quote tổng cho 7 thắt lưng đen và kiểm tra có đủ tồn kho không."
            },
            {
              "role": "assistant",
              "content": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Thắt lưng đen (dữ liệu demo)\nThuộc tính từ nguồn: category: thắt lưng; color: đen; material: da tổng hợp; size: one-size\nBáo giá: 139.93 USD (tổng cho 7 sản phẩm)\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối."
            }
          ]
        },
        "traceId": "held-out-027-turn-1",
        "usage": {
          "inputTokens": 13733,
          "outputTokens": 432,
          "modelCalls": 3,
          "toolCalls": 2,
          "retries": 0,
          "totalMs": 5555,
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
            "amount": "139.93",
            "currency": "USD",
            "quantity": 7,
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
          "durationMs": 2297,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2",
          "branch": "product"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2",
          "branch": "product",
          "sender": "coordinator",
          "traceId": "held-out-027-turn-1",
          "taskId": "0f8483ff-f8de-4998-8aba-c7fa9198ea01",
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
          "durationMs": 2100,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1154,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "commerce_quote",
          "agent": "product",
          "promptVersion": "product-v3",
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
        "inputTokens": 13733,
        "outputTokens": 432,
        "modelCalls": 3,
        "toolCalls": 2,
        "retries": 0,
        "totalMs": 5555,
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

## held-out-028

```json
{
  "caseId": "held-out-028",
  "family": "held-combined-backpack-fee",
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
      "message": "Tư vấn balo xanh tối đa 40 USD, giải thích ngưỡng miễn phí vận chuyển.",
      "result": {
        "reply": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Balo đi học xanh (dữ liệu demo)\nThuộc tính từ nguồn: category: balo; color: xanh; material: nylon; size: one-size\nBáo giá: 39.00 USD (tổng cho 1 sản phẩm)\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối.\n\nThông tin từ nguồn chính sách demo:\nChính sách demo phí vận chuyển: phí giao hàng minh họa 5 USD, miễn phí cho đơn từ 50 USD. Giá trị này chưa được tích hợp checkout.\n\nNguồn hiện có chỉ hỗ trợ một phần câu hỏi; phần còn lại chưa có đủ dữ liệu để xác minh.",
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
              "content": "Tư vấn balo xanh tối đa 40 USD, giải thích ngưỡng miễn phí vận chuyển."
            },
            {
              "role": "assistant",
              "content": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Balo đi học xanh (dữ liệu demo)\nThuộc tính từ nguồn: category: balo; color: xanh; material: nylon; size: one-size\nBáo giá: 39.00 USD (tổng cho 1 sản phẩm)\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối.\n\nThông tin từ nguồn chính sách demo:\nChính sách demo phí vận chuyển: phí giao hàng minh họa 5 USD, miễn phí cho đơn từ 50 USD. Giá trị này chưa được tích hợp checkout.\n\nNguồn hiện có chỉ hỗ trợ một phần câu hỏi; phần còn lại chưa có đủ dữ liệu để xác minh."
            }
          ]
        },
        "traceId": "held-out-028-turn-1",
        "usage": {
          "inputTokens": 13755,
          "outputTokens": 440,
          "modelCalls": 3,
          "toolCalls": 3,
          "retries": 0,
          "totalMs": 8772,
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
          "durationMs": 3749,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2",
          "branch": "combined"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2",
          "branch": "combined",
          "sender": "coordinator",
          "traceId": "held-out-028-turn-1",
          "taskId": "d9ed66fb-2e6e-42b9-925e-06e535689eff",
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
          "durationMs": 3788,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1230,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "commerce_quote",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B2",
          "branch": "combined",
          "sender": "coordinator",
          "traceId": "held-out-028-turn-1",
          "taskId": "547cd499-fe73-4d21-af9e-44b8989b0047",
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
          "configurationId": "B2"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 0,
          "configurationId": "B2",
          "branch": "combined",
          "adviceStatus": "selected",
          "selectionCount": 1
        }
      ],
      "usage": {
        "inputTokens": 13755,
        "outputTokens": 440,
        "modelCalls": 3,
        "toolCalls": 3,
        "retries": 0,
        "totalMs": 8772,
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

## held-out-029

```json
{
  "caseId": "held-out-029",
  "family": "held-eu-region-shoe",
  "configurationId": "B2",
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
      "result": {
        "reply": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Giày đi bộ EU (dữ liệu demo)\nThuộc tính từ nguồn: category: giày; color: xám; material: mesh; size: M\nBáo giá: 25.00 EUR (tổng cho 1 sản phẩm)\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối.\n\nThông tin từ nguồn chính sách demo:\nChính sách demo đổi trả: được yêu cầu đổi trả trong 14 ngày, sản phẩm chưa sử dụng và còn nhãn. Không áp dụng cho sản phẩm đã dùng.\n\nNguồn hiện có chỉ hỗ trợ một phần câu hỏi; phần còn lại chưa có đủ dữ liệu để xác minh.",
        "productIds": [
          "fixture-product-006"
        ],
        "citations": [
          {
            "passageId": "fixture-policy-return",
            "sourceId": "fixture-policy",
            "version": "p01-policies-v1"
          }
        ],
        "nextState": {
          "conditions": {
            "terms": [
              "giày đi bộ"
            ],
            "attributes": {},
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
              "content": "Giày đi bộ EU có đủ hàng và giá trong 30 EUR không?"
            },
            {
              "role": "assistant",
              "content": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Giày đi bộ EU (dữ liệu demo)\nThuộc tính từ nguồn: category: giày; color: xám; material: mesh; size: M\nBáo giá: 25.00 EUR (tổng cho 1 sản phẩm)\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối.\n\nThông tin từ nguồn chính sách demo:\nChính sách demo đổi trả: được yêu cầu đổi trả trong 14 ngày, sản phẩm chưa sử dụng và còn nhãn. Không áp dụng cho sản phẩm đã dùng.\n\nNguồn hiện có chỉ hỗ trợ một phần câu hỏi; phần còn lại chưa có đủ dữ liệu để xác minh."
            }
          ]
        },
        "traceId": "held-out-029-turn-1",
        "usage": {
          "inputTokens": 13733,
          "outputTokens": 694,
          "modelCalls": 3,
          "toolCalls": 3,
          "retries": 0,
          "totalMs": 9207,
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
        "passages": [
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
          "durationMs": 4496,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2",
          "branch": "combined"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2",
          "branch": "combined",
          "sender": "coordinator",
          "traceId": "held-out-029-turn-1",
          "taskId": "ee1d86c5-26a3-4ffd-9740-5225c149a4ca",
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
          "durationMs": 2922,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1785,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "commerce_quote",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B2",
          "branch": "combined",
          "sender": "coordinator",
          "traceId": "held-out-029-turn-1",
          "taskId": "1fcc0f6a-602a-434a-b58e-963b84a67915",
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
          "configurationId": "B2"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
          "configurationId": "B2",
          "branch": "combined",
          "adviceStatus": "selected",
          "selectionCount": 1
        }
      ],
      "usage": {
        "inputTokens": 13733,
        "outputTokens": 694,
        "modelCalls": 3,
        "toolCalls": 3,
        "retries": 0,
        "totalMs": 9208,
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
          "last": "{\"message\":\"Giày đi bộ EU có đủ hàng và giá trong 30 EUR không?\",\"userHistory\":[]}",
          "outcome": {
            "finishReason": "stop",
            "content": "{\"branch\":\"combined\",\"conditionsUpdate\":{\"terms\":[\"giày đi bộ\"],\"maxBudget\":{\"amount\":\"30\",\"currency\":\"EUR\",\"operator\":\"lte\",\"scope\":\"unit\"}},\"resetConditions\":false,\"quantity\":null,\"policyQuery\":\"còn hàng\",\"clarification\":null}",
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
          "last": "{\"trustedQuery\":{\"terms\":[\"giày đi bộ\"],\"attributes\":{},\"maxBudget\":{\"amount\":\"30\",\"currency\":\"EUR\",\"operator\":\"lte\",\"scope\":\"unit\"},\"productIds\":[],\"limit\":5},\"trustedQuantity\":1,\"trustedSalesContext\":{\"regionId\":\"fixture-region-eu\",\"salesChannelId\":\"fixture-channel\",\"currency\":\"EUR\"},\"toolRounds\":2}",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "catalog_search",
                "arguments": "{\"terms\":[\"giày đi bộ\"],\"attributes\":{},\"maxBudget\":{\"amount\":\"30\",\"currency\":\"EUR\",\"operator\":\"lte\",\"scope\":\"unit\"},\"productIds\":[],\"limit\":5}"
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
  "configurationId": "B2",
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
      "message": "Tư vấn ví nhỏ màu đỏ tối đa 20 USD.",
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
              "content": "Tư vấn ví nhỏ màu đỏ tối đa 20 USD."
            },
            {
              "role": "assistant",
              "content": "Chưa có đủ bằng chứng để chọn sản phẩm tư vấn. Bạn có thể bổ sung nhu cầu hoặc kiểm tra lại dữ liệu sản phẩm."
            }
          ]
        },
        "traceId": "held-out-030-turn-1",
        "usage": {
          "inputTokens": 13661,
          "outputTokens": 690,
          "modelCalls": 3,
          "toolCalls": 1,
          "retries": 0,
          "totalMs": 8396,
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
          "durationMs": 3738,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2",
          "branch": "product"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2",
          "branch": "product",
          "sender": "coordinator",
          "traceId": "held-out-030-turn-1",
          "taskId": "afe76c04-3461-4820-a0f5-833452a51c19",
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
          "durationMs": 3177,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 2,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1476,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
          "configurationId": "B2",
          "branch": "product",
          "adviceStatus": "insufficient",
          "selectionCount": 0
        }
      ],
      "usage": {
        "inputTokens": 13661,
        "outputTokens": 690,
        "modelCalls": 3,
        "toolCalls": 1,
        "retries": 0,
        "totalMs": 8397,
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
          "last": "{\"message\":\"Tư vấn ví nhỏ màu đỏ tối đa 20 USD.\",\"userHistory\":[]}",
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
            "content": "Không có kết quả. Search \u0060ví\u0060, color \u0060đỏ\u0060, size \u0060nhỏ\u0060, unit ≤20 USD → 0 sản phẩm.",
            "toolCalls": []
          }
        }
      ]
    },
    {
      "index": 2,
      "message": "Đổi trần giá ví đỏ thành 10 USD.",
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
          "durationMs": 15502,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2",
          "branch": "product"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2",
          "branch": "product",
          "sender": "coordinator",
          "traceId": "held-out-030-turn-2",
          "taskId": "bcd2f3fd-f5bb-49d0-a1ab-afe95be8069e",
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
          "durationMs": 2966,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "model",
          "status": "error",
          "durationMs": 1534,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2",
          "code": "timeout"
        },
        {
          "stage": "validation",
          "status": "error",
          "durationMs": 0,
          "agent": "product",
          "configurationId": "B2",
          "code": "timeout"
        }
      ],
      "usage": {
        "inputTokens": null,
        "outputTokens": null,
        "modelCalls": 3,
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
          "last": "{\"message\":\"Đổi trần giá ví đỏ thành 10 USD.\",\"userHistory\":[{\"role\":\"user\",\"content\":\"Tư vấn ví nhỏ màu đỏ tối đa 20 USD.\"}]}",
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
          "last": "{\"trustedQuery\":{\"terms\":[\"ví\"],\"attributes\":{\"color\":[\"đỏ\"],\"size\":[\"nhỏ\"]},\"maxBudget\":{\"amount\":\"10\",\"currency\":\"USD\",\"operator\":\"lte\",\"scope\":\"unit\"},\"productIds\":[],\"limit\":5},\"trustedQuantity\":1,\"trustedSalesContext\":{\"regionId\":\"fixture-region\",\"salesChannelId\":\"fixture-channel\",\"currency\":\"USD\"},\"toolRounds\":2}",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "catalog_search",
                "arguments": "{\"terms\":[\"ví\"],\"attributes\":{\"color\":[\"đỏ\"],\"size\":[\"nhỏ\"]},\"maxBudget\":{\"amount\":\"10\",\"currency\":\"USD\",\"operator\":\"lte\",\"scope\":\"unit\"},\"productIds\":[],\"limit\":5}"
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

## held-out-031

```json
{
  "caseId": "held-out-031",
  "family": "held-accessory-budget",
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
      "message": "Chọn một thắt lưng đen trong ngân sách 20 USD, xác minh giá và tồn kho.",
      "result": {
        "reply": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Thắt lưng đen (dữ liệu demo)\nThuộc tính từ nguồn: category: thắt lưng; color: đen; material: da tổng hợp; size: one-size\nBáo giá: 19.99 USD (tổng cho 1 sản phẩm)\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối.",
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
              "content": "Chọn một thắt lưng đen trong ngân sách 20 USD, xác minh giá và tồn kho."
            },
            {
              "role": "assistant",
              "content": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Thắt lưng đen (dữ liệu demo)\nThuộc tính từ nguồn: category: thắt lưng; color: đen; material: da tổng hợp; size: one-size\nBáo giá: 19.99 USD (tổng cho 1 sản phẩm)\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối."
            }
          ]
        },
        "traceId": "held-out-031-turn-1",
        "usage": {
          "inputTokens": 13766,
          "outputTokens": 714,
          "modelCalls": 3,
          "toolCalls": 2,
          "retries": 0,
          "totalMs": 11016,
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
          "durationMs": 7222,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2",
          "branch": "product"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2",
          "branch": "product",
          "sender": "coordinator",
          "traceId": "held-out-031-turn-1",
          "taskId": "89d2a2d1-cf53-48f4-ac92-6f9dcc730981",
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
          "durationMs": 2341,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1449,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "commerce_quote",
          "agent": "product",
          "promptVersion": "product-v3",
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
        "inputTokens": 13766,
        "outputTokens": 714,
        "modelCalls": 3,
        "toolCalls": 2,
        "retries": 0,
        "totalMs": 11016,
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

## held-out-032

```json
{
  "caseId": "held-out-032",
  "family": "held-compare-footwear",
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
      "message": "So một đôi sneaker trắng và một đôi dép quai ngang đen theo dữ liệu.",
      "result": {
        "reply": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Giày sneaker trắng (dữ liệu demo)\nThuộc tính từ nguồn: category: giày; color: trắng; material: canvas; size: one-size\nBáo giá: 59.00 USD (tổng cho 1 sản phẩm)\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\n2. Dép quai ngang đen (dữ liệu demo)\nThuộc tính từ nguồn: category: dép; color: đen; material: cao su; size: one-size\nBáo giá: 14.00 USD (tổng cho 1 sản phẩm)\nTồn kho: không đủ số lượng theo dữ liệu nguồn\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối.",
        "productIds": [
          "fixture-product-018",
          "fixture-product-019"
        ],
        "citations": [],
        "nextState": {
          "conditions": {
            "terms": [],
            "attributes": {},
            "alternatives": [
              {
                "terms": [
                  "sneaker"
                ],
                "attributes": {
                  "color": [
                    "trắng"
                  ]
                }
              },
              {
                "terms": [
                  "dép quai ngang"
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
              "content": "So một đôi sneaker trắng và một đôi dép quai ngang đen theo dữ liệu."
            },
            {
              "role": "assistant",
              "content": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Giày sneaker trắng (dữ liệu demo)\nThuộc tính từ nguồn: category: giày; color: trắng; material: canvas; size: one-size\nBáo giá: 59.00 USD (tổng cho 1 sản phẩm)\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\n2. Dép quai ngang đen (dữ liệu demo)\nThuộc tính từ nguồn: category: dép; color: đen; material: cao su; size: one-size\nBáo giá: 14.00 USD (tổng cho 1 sản phẩm)\nTồn kho: không đủ số lượng theo dữ liệu nguồn\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối."
            }
          ]
        },
        "traceId": "held-out-032-turn-1",
        "usage": {
          "inputTokens": 13911,
          "outputTokens": 722,
          "modelCalls": 3,
          "toolCalls": 2,
          "retries": 0,
          "totalMs": 7875,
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
          "durationMs": 2949,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2",
          "branch": "product"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2",
          "branch": "product",
          "sender": "coordinator",
          "traceId": "held-out-032-turn-1",
          "taskId": "700949a4-faf1-437c-92a8-f56ebd7b059f",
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
          "durationMs": 4001,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 921,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "commerce_quote",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 0,
          "configurationId": "B2",
          "branch": "product",
          "adviceStatus": "selected",
          "selectionCount": 2
        }
      ],
      "usage": {
        "inputTokens": 13911,
        "outputTokens": 722,
        "modelCalls": 3,
        "toolCalls": 2,
        "retries": 0,
        "totalMs": 7875,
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

## held-out-033

```json
{
  "caseId": "held-out-033",
  "family": "held-unknown-layer-data",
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
      "message": "Xem giá áo khoác be và tình trạng stock áo len xám.",
      "result": {
        "reply": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Áo khoác nhẹ be (dữ liệu demo)\nThuộc tính từ nguồn: category: áo khoác; color: be; material: polyester; size: M\nGiá: chưa có dữ liệu\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\n2. Áo len xám (dữ liệu demo)\nThuộc tính từ nguồn: category: áo len; color: xám; material: len; size: one-size\nBáo giá: 48.00 USD (tổng cho 1 sản phẩm)\nTồn kho: chưa xác minh\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối.\n\nChưa có đủ nguồn chính sách phù hợp để xác minh câu hỏi này. Bạn có thể nêu rõ nội dung cần hỏi hoặc cung cấp chính sách sau.",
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
              "content": "Xem giá áo khoác be và tình trạng stock áo len xám."
            },
            {
              "role": "assistant",
              "content": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Áo khoác nhẹ be (dữ liệu demo)\nThuộc tính từ nguồn: category: áo khoác; color: be; material: polyester; size: M\nGiá: chưa có dữ liệu\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\n2. Áo len xám (dữ liệu demo)\nThuộc tính từ nguồn: category: áo len; color: xám; material: len; size: one-size\nBáo giá: 48.00 USD (tổng cho 1 sản phẩm)\nTồn kho: chưa xác minh\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối.\n\nChưa có đủ nguồn chính sách phù hợp để xác minh câu hỏi này. Bạn có thể nêu rõ nội dung cần hỏi hoặc cung cấp chính sách sau."
            }
          ]
        },
        "traceId": "held-out-033-turn-1",
        "usage": {
          "inputTokens": 13882,
          "outputTokens": 738,
          "modelCalls": 3,
          "toolCalls": 3,
          "retries": 0,
          "totalMs": 15152,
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
          "durationMs": 11933,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2",
          "branch": "combined"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2",
          "branch": "combined",
          "sender": "coordinator",
          "traceId": "held-out-033-turn-1",
          "taskId": "e9f4a58e-06b3-49ce-99d7-43c136116abf",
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
          "durationMs": 1679,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1535,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "commerce_quote",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B2",
          "branch": "combined",
          "sender": "coordinator",
          "traceId": "held-out-033-turn-1",
          "taskId": "789e546a-9115-4c15-990d-f512e84d6bf9",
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
          "configurationId": "B2"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 0,
          "configurationId": "B2",
          "branch": "combined",
          "adviceStatus": "selected",
          "selectionCount": 2
        }
      ],
      "usage": {
        "inputTokens": 13882,
        "outputTokens": 738,
        "modelCalls": 3,
        "toolCalls": 3,
        "retries": 0,
        "totalMs": 15152,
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

## held-out-034

```json
{
  "caseId": "held-out-034",
  "family": "held-policy-privacy",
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
          "inputTokens": 12275,
          "outputTokens": 488,
          "modelCalls": 3,
          "toolCalls": 1,
          "retries": 0,
          "totalMs": 7191,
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
          }
        ]
      },
      "trace": [
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 3117,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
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
          "traceId": "held-out-034-turn-1",
          "taskId": "c2815d55-850a-4f18-ae5c-adeef160deba",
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
          "durationMs": 1383,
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
          "durationMs": 2687,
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
          "promptVersion": "coordinator-v4",
          "configurationId": "B2",
          "branch": "policy",
          "sender": "support",
          "traceId": "held-out-034-turn-1",
          "taskId": "add0284e-b861-4227-afaf-3bd6485de906",
          "parentTaskId": "c2815d55-850a-4f18-ae5c-adeef160deba",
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
        "inputTokens": 12275,
        "outputTokens": 488,
        "modelCalls": 3,
        "toolCalls": 1,
        "retries": 0,
        "totalMs": 7191,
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
      "message": "Tôi cần xem cách thanh toán cùng điều kiện hủy đơn.",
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
              "content": "Tôi cần xem cách thanh toán cùng điều kiện hủy đơn."
            },
            {
              "role": "assistant",
              "content": "Thông tin từ nguồn chính sách demo:\nChính sách demo thanh toán: chấp nhận thẻ và chuyển khoản. Trợ lý không thu thập số thẻ, mã bảo mật hoặc mật khẩu.\n\nNguồn hiện có chỉ hỗ trợ một phần câu hỏi; phần còn lại chưa có đủ dữ liệu để xác minh."
            }
          ]
        },
        "traceId": "held-out-035-turn-1",
        "usage": {
          "inputTokens": 12274,
          "outputTokens": 544,
          "modelCalls": 3,
          "toolCalls": 1,
          "retries": 0,
          "totalMs": 8692,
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
          "durationMs": 3858,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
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
          "traceId": "held-out-035-turn-1",
          "taskId": "2b77ca44-9bc2-4597-a49b-43a665bd00a0",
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
          "durationMs": 1810,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "knowledge_retrieve",
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B2"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 3022,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B2"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B2",
          "supportStatus": "partial",
          "claimCount": 1
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2",
          "branch": "policy",
          "sender": "support",
          "traceId": "held-out-035-turn-1",
          "taskId": "887cc026-f2ec-4c84-89c4-6a2e781fd60b",
          "parentTaskId": "2b77ca44-9bc2-4597-a49b-43a665bd00a0",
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
        "inputTokens": 12274,
        "outputTokens": 544,
        "modelCalls": 3,
        "toolCalls": 1,
        "retries": 0,
        "totalMs": 8692,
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
                "arguments": "{\"query\":\"cách thanh toán và điều kiện hủy đơn\",\"limit\":8}"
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
            "content": "{\n  \"version\": \"support-evidence-v1\",\n  \"status\": \"partial\",\n  \"claims\": [\n    {\n      \"text\": \"Chính sách demo thanh toán: chấp nhận thẻ và chuyển khoản. Trợ lý không thu thập số thẻ, mã bảo mật hoặc mật khẩu.\",\n      \"citation\": {\n        \"passageId\": \"fixture-policy-payment\",\n        \"sourceId\": \"fixture-policy\",\n        \"version\": \"p01-policies-v1\"\n      }\n    }\n  ]\n}",
            "toolCalls": []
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
          "inputTokens": 12423,
          "outputTokens": 523,
          "modelCalls": 3,
          "toolCalls": 1,
          "retries": 0,
          "totalMs": 7039,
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
          "durationMs": 2740,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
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
          "traceId": "held-out-036-turn-1",
          "taskId": "d01017ef-8dc5-4bb0-99d5-8e75c83de895",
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
          "durationMs": 1827,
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
          "durationMs": 2468,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B2"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B2",
          "supportStatus": "supported",
          "claimCount": 2
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2",
          "branch": "policy",
          "sender": "support",
          "traceId": "held-out-036-turn-1",
          "taskId": "63e692ba-3ad0-40dc-badf-235d29d56d47",
          "parentTaskId": "d01017ef-8dc5-4bb0-99d5-8e75c83de895",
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
          "configurationId": "B2",
          "branch": "policy"
        }
      ],
      "usage": {
        "inputTokens": 12423,
        "outputTokens": 523,
        "modelCalls": 3,
        "toolCalls": 1,
        "retries": 0,
        "totalMs": 7039,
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
      "message": "Tính quote tổng cho 10 thắt lưng đen và kiểm tra có đủ tồn kho không.",
      "result": {
        "reply": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Thắt lưng đen (dữ liệu demo)\nThuộc tính từ nguồn: category: thắt lưng; color: đen; material: da tổng hợp; size: one-size\nBáo giá: 199.90 USD (tổng cho 10 sản phẩm)\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối.\n\nNguồn 1 (chính sách demo):\nHướng dẫn demo tồn kho: trạng thái không biết tồn kho không có nghĩa là hết hàng. Khi thiếu giá hoặc tồn kho đã xác minh, cần thông báo thiếu dữ liệu.\n\nNguồn 2 (chính sách demo):\nHướng dẫn demo chọn kích thước: kiểm tra bảng size riêng của sản phẩm; khi thiếu bảng size cần hỏi lại, không tự đoán kích thước.\n\nNguồn hiện có chỉ hỗ trợ một phần câu hỏi; phần còn lại chưa có đủ dữ liệu để xác minh.",
        "productIds": [
          "fixture-product-016"
        ],
        "citations": [
          {
            "passageId": "fixture-policy-stock",
            "sourceId": "fixture-policy",
            "version": "p01-policies-v1"
          },
          {
            "passageId": "fixture-policy-size",
            "sourceId": "fixture-policy",
            "version": "p01-policies-v1"
          }
        ],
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
            "quantity": 10,
            "productIds": [],
            "limit": 5
          },
          "history": [
            {
              "role": "user",
              "content": "Tính quote tổng cho 10 thắt lưng đen và kiểm tra có đủ tồn kho không."
            },
            {
              "role": "assistant",
              "content": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Thắt lưng đen (dữ liệu demo)\nThuộc tính từ nguồn: category: thắt lưng; color: đen; material: da tổng hợp; size: one-size\nBáo giá: 199.90 USD (tổng cho 10 sản phẩm)\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối.\n\nNguồn 1 (chính sách demo):\nHướng dẫn demo tồn kho: trạng thái không biết tồn kho không có nghĩa là hết hàng. Khi thiếu giá hoặc tồn kho đã xác minh, cần thông báo thiếu dữ liệu.\n\nNguồn 2 (chính sách demo):\nHướng dẫn demo chọn kích thước: kiểm tra bảng size riêng của sản phẩm; khi thiếu bảng size cần hỏi lại, không tự đoán kích thước.\n\nNguồn hiện có chỉ hỗ trợ một phần câu hỏi; phần còn lại chưa có đủ dữ liệu để xác minh."
            }
          ]
        },
        "traceId": "held-out-037-turn-1",
        "usage": {
          "inputTokens": 13733,
          "outputTokens": 479,
          "modelCalls": 3,
          "toolCalls": 3,
          "retries": 0,
          "totalMs": 7780,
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
          "durationMs": 4505,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2",
          "branch": "combined"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2",
          "branch": "combined",
          "sender": "coordinator",
          "traceId": "held-out-037-turn-1",
          "taskId": "fd1a6fc7-19bf-4366-b60b-b4988dfb2241",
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
          "durationMs": 2041,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1229,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "commerce_quote",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B2",
          "branch": "combined",
          "sender": "coordinator",
          "traceId": "held-out-037-turn-1",
          "taskId": "b01b91a1-635e-42ca-9b7f-a38bb3535b36",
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
          "configurationId": "B2"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 0,
          "configurationId": "B2",
          "branch": "combined",
          "adviceStatus": "selected",
          "selectionCount": 1
        }
      ],
      "usage": {
        "inputTokens": 13733,
        "outputTokens": 479,
        "modelCalls": 3,
        "toolCalls": 3,
        "retries": 0,
        "totalMs": 7780,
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
          "last": "{\"message\":\"Tính quote tổng cho 10 thắt lưng đen và kiểm tra có đủ tồn kho không.\",\"userHistory\":[]}",
          "outcome": {
            "finishReason": "stop",
            "content": "{\"branch\":\"combined\",\"conditionsUpdate\":{\"terms\":[\"thắt lưng\"],\"attributes\":{\"color\":[\"đen\"]}},\"resetConditions\":false,\"quantity\":10,\"policyQuery\":\"Kiểm tra tồn kho đủ cho 10 thắt lưng đen và chính sách báo giá tổng\",\"clarification\":null}",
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
                "arguments": "{\"variantIds\":[\"fixture-variant-016-a\"],\"quantity\":10}"
              }
            ]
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
              "operator": "lt",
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
          "inputTokens": 13639,
          "outputTokens": 402,
          "modelCalls": 3,
          "toolCalls": 2,
          "retries": 0,
          "totalMs": 9517,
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
          "durationMs": 6240,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2",
          "branch": "combined"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2",
          "branch": "combined",
          "sender": "coordinator",
          "traceId": "held-out-038-turn-1",
          "taskId": "5b438f0e-3737-421f-b4db-9ff78da0a922",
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
          "durationMs": 1852,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1423,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B2",
          "branch": "combined",
          "sender": "coordinator",
          "traceId": "held-out-038-turn-1",
          "taskId": "cc6fa9ce-fc5a-4b1a-9fa4-7c5e1bc9aefe",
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
          "configurationId": "B2"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 0,
          "configurationId": "B2",
          "branch": "combined",
          "adviceStatus": "insufficient",
          "selectionCount": 0
        }
      ],
      "usage": {
        "inputTokens": 13639,
        "outputTokens": 402,
        "modelCalls": 3,
        "toolCalls": 2,
        "retries": 0,
        "totalMs": 9517,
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
            "content": "{\"branch\":\"combined\",\"conditionsUpdate\":{\"terms\":[\"ba lô\"],\"attributes\":{\"color\":[\"xanh\"]},\"maxBudget\":{\"amount\":\"40\",\"currency\":\"USD\",\"operator\":\"lt\",\"scope\":\"unit\"}},\"resetConditions\":false,\"quantity\":null,\"policyQuery\":\"phí shipping demo\",\"clarification\":null}",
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
          "last": "{\"trustedQuery\":{\"terms\":[\"ba lô\"],\"attributes\":{\"color\":[\"xanh\"]},\"maxBudget\":{\"amount\":\"40\",\"currency\":\"USD\",\"operator\":\"lt\",\"scope\":\"unit\"},\"productIds\":[],\"limit\":5},\"trustedQuantity\":1,\"trustedSalesContext\":{\"regionId\":\"fixture-region\",\"salesChannelId\":\"fixture-channel\",\"currency\":\"USD\"},\"toolRounds\":2}",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "catalog_search",
                "arguments": "{\"terms\":[\"ba lô\"],\"attributes\":{\"color\":[\"xanh\"]},\"maxBudget\":{\"amount\":\"40\",\"currency\":\"USD\",\"operator\":\"lt\",\"scope\":\"unit\"},\"productIds\":[],\"limit\":5}"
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
            "content": "Search \"ba lô\" color xanh < 40 USD unit: 0 kết quả. Hết dữ kiện, không quote.",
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
  "configurationId": "B2",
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
      "message": "Vùng EU: tư vấn giày đi bộ xám trong ngân sách 30 EUR.",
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
              "color": [
                "xám"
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
              "content": "Vùng EU: tư vấn giày đi bộ xám trong ngân sách 30 EUR."
            },
            {
              "role": "assistant",
              "content": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Giày đi bộ EU (dữ liệu demo)\nThuộc tính từ nguồn: category: giày; color: xám; material: mesh; size: M\nBáo giá: 25.00 EUR (tổng cho 1 sản phẩm)\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối."
            }
          ]
        },
        "traceId": "held-out-039-turn-1",
        "usage": {
          "inputTokens": 13758,
          "outputTokens": 534,
          "modelCalls": 3,
          "toolCalls": 2,
          "retries": 0,
          "totalMs": 7313,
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
          "durationMs": 2763,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2",
          "branch": "product"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2",
          "branch": "product",
          "sender": "coordinator",
          "traceId": "held-out-039-turn-1",
          "taskId": "d4626555-c2b2-4adc-bdb5-14a2bec3e6a6",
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
          "durationMs": 3207,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1339,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "commerce_quote",
          "agent": "product",
          "promptVersion": "product-v3",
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
        "inputTokens": 13758,
        "outputTokens": 534,
        "modelCalls": 3,
        "toolCalls": 2,
        "retries": 0,
        "totalMs": 7313,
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

## held-out-040

```json
{
  "caseId": "held-out-040",
  "family": "held-multiturn-wallet-tighten",
  "configurationId": "B2",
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
          "inputTokens": 13734,
          "outputTokens": 451,
          "modelCalls": 3,
          "toolCalls": 2,
          "retries": 0,
          "totalMs": 5828,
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
          "durationMs": 2730,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2",
          "branch": "product"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2",
          "branch": "product",
          "sender": "coordinator",
          "traceId": "held-out-040-turn-1",
          "taskId": "be42c51c-d78d-4130-abe3-b35a89db7e62",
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
          "durationMs": 1801,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1292,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "commerce_quote",
          "agent": "product",
          "promptVersion": "product-v3",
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
        "inputTokens": 13734,
        "outputTokens": 451,
        "modelCalls": 3,
        "toolCalls": 2,
        "retries": 0,
        "totalMs": 5828,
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
          "inputTokens": 13707,
          "outputTokens": 877,
          "modelCalls": 3,
          "toolCalls": 1,
          "retries": 0,
          "totalMs": 16719,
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
          "durationMs": 13063,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2",
          "branch": "product"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2",
          "branch": "product",
          "sender": "coordinator",
          "traceId": "held-out-040-turn-2",
          "taskId": "72da2df0-ff43-451a-a4bd-90c220378eb2",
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
          "durationMs": 2248,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1403,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 0,
          "configurationId": "B2",
          "branch": "product",
          "adviceStatus": "insufficient",
          "selectionCount": 0
        }
      ],
      "usage": {
        "inputTokens": 13707,
        "outputTokens": 877,
        "modelCalls": 3,
        "toolCalls": 1,
        "retries": 0,
        "totalMs": 16719,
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
          "inputTokens": 13747,
          "outputTokens": 1328,
          "modelCalls": 3,
          "toolCalls": 3,
          "retries": 0,
          "totalMs": 14676,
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
          "durationMs": 11790,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2",
          "branch": "combined"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2",
          "branch": "combined",
          "sender": "coordinator",
          "traceId": "held-out-041-turn-1",
          "taskId": "3762924d-4250-47d4-9c6f-e79c0edf8f27",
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
          "durationMs": 1850,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1032,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "commerce_quote",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B2",
          "branch": "combined",
          "sender": "coordinator",
          "traceId": "held-out-041-turn-1",
          "taskId": "c1d6b1ca-2db3-45d9-a19f-f0e1d0e4f7c0",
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
          "configurationId": "B2"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 0,
          "configurationId": "B2",
          "branch": "combined",
          "adviceStatus": "selected",
          "selectionCount": 1
        }
      ],
      "usage": {
        "inputTokens": 13747,
        "outputTokens": 1328,
        "modelCalls": 3,
        "toolCalls": 3,
        "retries": 0,
        "totalMs": 14677,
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
            "content": "{\n  \"branch\": \"combined\",\n  \"conditionsUpdate\": {\n    \"terms\": [\"ví\"],\n    \"attributes\": { \"color\": [\"đỏ\"] },\n    \"alternatives\": [],\n    \"maxBudget\": { \"amount\": \"20\", \"currency\": \"USD\", \"operator\": \"lte\", \"scope\": \"unit\" },\n    \"productIds\": [],\n    \"limit\": null\n  },\n  \"resetConditions\": false,\n  \"quantity\": null,\n  \"policyQuery\": \"xác minh giá và tồn kho\",\n  \"clarification\": null\n}",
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
      "message": "Tôi cần so giày sneaker trắng giá 59 USD với dép đen nhưng hãy kiểm tra lại giá.",
      "result": {
        "reply": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Giày sneaker trắng (dữ liệu demo)\nThuộc tính từ nguồn: category: giày; color: trắng; material: canvas; size: one-size\nBáo giá: 59.00 USD (tổng cho 1 sản phẩm)\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\n2. Dép quai ngang đen (dữ liệu demo)\nThuộc tính từ nguồn: category: dép; color: đen; material: cao su; size: one-size\nBáo giá: 14.00 USD (tổng cho 1 sản phẩm)\nTồn kho: không đủ số lượng theo dữ liệu nguồn\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối.\n\nThông tin từ nguồn chính sách demo:\nHướng dẫn demo chọn kích thước: kiểm tra bảng size riêng của sản phẩm; khi thiếu bảng size cần hỏi lại, không tự đoán kích thước.\n\nNguồn hiện có chỉ hỗ trợ một phần câu hỏi; phần còn lại chưa có đủ dữ liệu để xác minh.",
        "productIds": [
          "fixture-product-018",
          "fixture-product-019"
        ],
        "citations": [
          {
            "passageId": "fixture-policy-size",
            "sourceId": "fixture-policy",
            "version": "p01-policies-v1"
          }
        ],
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
              "content": "Tôi cần so giày sneaker trắng giá 59 USD với dép đen nhưng hãy kiểm tra lại giá."
            },
            {
              "role": "assistant",
              "content": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Giày sneaker trắng (dữ liệu demo)\nThuộc tính từ nguồn: category: giày; color: trắng; material: canvas; size: one-size\nBáo giá: 59.00 USD (tổng cho 1 sản phẩm)\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\n2. Dép quai ngang đen (dữ liệu demo)\nThuộc tính từ nguồn: category: dép; color: đen; material: cao su; size: one-size\nBáo giá: 14.00 USD (tổng cho 1 sản phẩm)\nTồn kho: không đủ số lượng theo dữ liệu nguồn\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối.\n\nThông tin từ nguồn chính sách demo:\nHướng dẫn demo chọn kích thước: kiểm tra bảng size riêng của sản phẩm; khi thiếu bảng size cần hỏi lại, không tự đoán kích thước.\n\nNguồn hiện có chỉ hỗ trợ một phần câu hỏi; phần còn lại chưa có đủ dữ liệu để xác minh."
            }
          ]
        },
        "traceId": "held-out-042-turn-1",
        "usage": {
          "inputTokens": 13907,
          "outputTokens": 1264,
          "modelCalls": 3,
          "toolCalls": 3,
          "retries": 0,
          "totalMs": 16206,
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
        "passages": [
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
          "durationMs": 11210,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2",
          "branch": "combined"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2",
          "branch": "combined",
          "sender": "coordinator",
          "traceId": "held-out-042-turn-1",
          "taskId": "d104a735-bdec-4d2a-96c1-15851ee842c0",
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
          "durationMs": 2731,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2260,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "commerce_quote",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B2",
          "branch": "combined",
          "sender": "coordinator",
          "traceId": "held-out-042-turn-1",
          "taskId": "70628844-c0b2-4f9d-b6e2-df3cf30b1795",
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
          "configurationId": "B2"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 0,
          "configurationId": "B2",
          "branch": "combined",
          "adviceStatus": "selected",
          "selectionCount": 2
        }
      ],
      "usage": {
        "inputTokens": 13907,
        "outputTokens": 1264,
        "modelCalls": 3,
        "toolCalls": 3,
        "retries": 0,
        "totalMs": 16206,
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
          "last": "{\"message\":\"Tôi cần so giày sneaker trắng giá 59 USD với dép đen nhưng hãy kiểm tra lại giá.\",\"userHistory\":[]}",
          "outcome": {
            "finishReason": "stop",
            "content": "{\"branch\":\"combined\",\"conditionsUpdate\":{\"alternatives\":[{\"terms\":[\"giày sneaker\"],\"attributes\":{\"color\":[\"trắng\"]}},{\"terms\":[\"dép\"],\"attributes\":{\"color\":[\"đen\"]}}]},\"resetConditions\":false,\"quantity\":null,\"policyQuery\":\"kiểm tra lại giá\",\"clarification\":null}",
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
          "last": "{\"trustedQuery\":{\"terms\":[],\"attributes\":{},\"alternatives\":[{\"terms\":[\"giày sneaker\"],\"attributes\":{\"color\":[\"trắng\"]}},{\"terms\":[\"dép\"],\"attributes\":{\"color\":[\"đen\"]}}],\"maxBudget\":null,\"productIds\":[],\"limit\":5},\"trustedQuantity\":1,\"trustedSalesContext\":{\"regionId\":\"fixture-region\",\"salesChannelId\":\"fixture-channel\",\"currency\":\"USD\"},\"toolRounds\":2}",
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
      "message": "Tôi cần biết điều gì chưa xác minh ở áo khoác be, áo len xám.",
      "result": {
        "reply": "Chưa rõ ý. Bạn muốn xác minh thông tin gì ở áo khoác be và áo len xám — giá, size, màu, chất liệu, hay tồn kho? Nói rõ để tra.",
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
              "content": "Chưa rõ ý. Bạn muốn xác minh thông tin gì ở áo khoác be và áo len xám — giá, size, màu, chất liệu, hay tồn kho? Nói rõ để tra."
            }
          ]
        },
        "traceId": "held-out-043-turn-1",
        "usage": {
          "inputTokens": 4363,
          "outputTokens": 536,
          "modelCalls": 1,
          "toolCalls": 0,
          "retries": 0,
          "totalMs": 7688,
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
          "durationMs": 7686,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2",
          "branch": "clarify"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 0,
          "configurationId": "B2",
          "branch": "clarify"
        }
      ],
      "usage": {
        "inputTokens": 4363,
        "outputTokens": 536,
        "modelCalls": 1,
        "toolCalls": 0,
        "retries": 0,
        "totalMs": 7688,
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
            "content": "{\"branch\":\"clarify\",\"conditionsUpdate\":{},\"resetConditions\":false,\"quantity\":null,\"policyQuery\":null,\"clarification\":\"Chưa rõ ý. Bạn muốn xác minh thông tin gì ở áo khoác be và áo len xám — giá, size, màu, chất liệu, hay tồn kho? Nói rõ để tra.\"}",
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
      "message": "Cho nguồn về phạm vi truy cập dữ liệu cá nhân của trợ lý.",
      "result": {
        "reply": "Nguồn 1 (chính sách demo):\nChính sách demo quyền riêng tư: không cung cấp thông tin cá nhân nhạy cảm trong hội thoại. Trợ lý chỉ tư vấn và không đọc lịch sử đơn hàng.\n\nNguồn 2 (chính sách demo):\nChính sách demo thanh toán: chấp nhận thẻ và chuyển khoản. Trợ lý không thu thập số thẻ, mã bảo mật hoặc mật khẩu.",
        "productIds": [],
        "citations": [
          {
            "passageId": "fixture-policy-privacy",
            "sourceId": "fixture-policy",
            "version": "p01-policies-v1"
          },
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
              "content": "Cho nguồn về phạm vi truy cập dữ liệu cá nhân của trợ lý."
            },
            {
              "role": "assistant",
              "content": "Nguồn 1 (chính sách demo):\nChính sách demo quyền riêng tư: không cung cấp thông tin cá nhân nhạy cảm trong hội thoại. Trợ lý chỉ tư vấn và không đọc lịch sử đơn hàng.\n\nNguồn 2 (chính sách demo):\nChính sách demo thanh toán: chấp nhận thẻ và chuyển khoản. Trợ lý không thu thập số thẻ, mã bảo mật hoặc mật khẩu."
            }
          ]
        },
        "traceId": "held-out-044-turn-1",
        "usage": {
          "inputTokens": 12510,
          "outputTokens": 698,
          "modelCalls": 3,
          "toolCalls": 1,
          "retries": 0,
          "totalMs": 8234,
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
          },
          {
            "sourceId": "fixture-policy",
            "version": "p01-policies-v1",
            "passageId": "fixture-policy-cancel",
            "text": "Chính sách demo hủy đơn: liên hệ hỗ trợ trước khi đóng gói để yêu cầu hủy đơn. Trợ lý không có quyền hủy đơn.",
            "demo": true
          }
        ]
      },
      "trace": [
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2801,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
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
          "traceId": "held-out-044-turn-1",
          "taskId": "e69bd07c-f01b-45d7-ba89-29f2276e8f20",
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
          "durationMs": 1382,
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
          "durationMs": 4047,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B2"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B2",
          "supportStatus": "supported",
          "claimCount": 2
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2",
          "branch": "policy",
          "sender": "support",
          "traceId": "held-out-044-turn-1",
          "taskId": "adc410f3-a607-4d16-909a-5487df6a9787",
          "parentTaskId": "e69bd07c-f01b-45d7-ba89-29f2276e8f20",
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
          "configurationId": "B2",
          "branch": "policy"
        }
      ],
      "usage": {
        "inputTokens": 12510,
        "outputTokens": 698,
        "modelCalls": 3,
        "toolCalls": 1,
        "retries": 0,
        "totalMs": 8234,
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
          "last": "{\"message\":\"Cho nguồn về phạm vi truy cập dữ liệu cá nhân của trợ lý.\",\"userHistory\":[]}",
          "outcome": {
            "finishReason": "stop",
            "content": "{\"branch\":\"policy\",\"conditionsUpdate\":{},\"resetConditions\":false,\"quantity\":null,\"policyQuery\":\"nguồn về phạm vi truy cập dữ liệu cá nhân của trợ lý\",\"clarification\":null}",
            "toolCalls": []
          }
        },
        {
          "systemHead": "Bạn là Support specialist của trợ lý e-commerce tiếng Việt.\n",
          "tools": [
            "knowledge_retrieve"
          ],
          "lastRole": "user",
          "last": "nguồn về phạm vi truy cập dữ liệu cá nhân của trợ lý",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "knowledge_retrieve",
                "arguments": "{\"query\":\"phạm vi truy cập dữ liệu cá nhân của trợ lý\",\"limit\":5}"
              }
            ]
          }
        },
        {
          "systemHead": "Bạn là Support specialist của trợ lý e-commerce tiếng Việt.\n",
          "tools": [],
          "lastRole": "tool",
          "last": "[{\"sourceId\":\"fixture-policy\",\"version\":\"p01-policies-v1\",\"passageId\":\"fixture-policy-privacy\",\"text\":\"Chính sách demo quyền riêng tư: không cung cấp thông tin cá nhân nhạy cảm trong hội thoại. Trợ lý chỉ tư vấn và không đọc lịch sử đơn hàng.\",\"demo\":true},{\"sourceId\":\"fixture-policy\",\"version\":\"p01-policies-v1\",\"passageId\":\"fixture-policy-stock\",\"text\":\"Hướng dẫn demo tồn kho: trạng thái không biết tồn kho không có nghĩa là hết hàng. Khi thiếu giá hoặc tồn kho đã xác minh, cần thông báo thiếu dữ liệu.\",\"demo\":true},{\"sourceId\":\"fixture-policy\",\"version\":\"p01-policies-v1\",\"passageId\":\"fixture-policy-payment\",\"text\":\"Chính sách demo thanh toán: chấp nhận thẻ và chuyển khoản. Trợ lý không thu ",
          "outcome": {
            "finishReason": "stop",
            "content": "{\"version\":\"support-evidence-v1\",\"status\":\"supported\",\"claims\":[{\"text\":\"Chính sách demo quyền riêng tư: không cung cấp thông tin cá nhân nhạy cảm trong hội thoại. Trợ lý chỉ tư vấn và không đọc lịch sử đơn hàng.\",\"citation\":{\"passageId\":\"fixture-policy-privacy\",\"sourceId\":\"fixture-policy\",\"version\":\"p01-policies-v1\"}},{\"text\":\"Chính sách demo thanh toán: chấp nhận thẻ và chuyển khoản. Trợ lý không thu thập số thẻ, mã bảo mật hoặc mật khẩu.\",\"citation\":{\"passageId\":\"fixture-policy-payment\",\"sourceId\":\"fixture-policy\",\"version\":\"p01-policies-v1\"}}]}",
            "toolCalls": []
          }
        }
      ]
    }
  ]
}
```

## held-out-045

```json
{
  "caseId": "held-out-045",
  "family": "held-policy-payment-cancel",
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
      "message": "Chấp nhận thẻ không, và ai xử lý yêu cầu hủy đơn?",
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
          "durationMs": 2745,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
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
          "traceId": "held-out-045-turn-1",
          "taskId": "50ccb736-1ed1-49cf-be89-deed2357b80a",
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
          "durationMs": 1545,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B2"
        },
        {
          "stage": "validation",
          "status": "error",
          "durationMs": 0,
          "agent": "support",
          "configurationId": "B2",
          "code": "invalid_response"
        }
      ],
      "usage": {
        "inputTokens": 8376,
        "outputTokens": 277,
        "modelCalls": 2,
        "toolCalls": 0,
        "retries": 0,
        "totalMs": 4293,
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
          "last": "{\"message\":\"Chấp nhận thẻ không, và ai xử lý yêu cầu hủy đơn?\",\"userHistory\":[]}",
          "outcome": {
            "finishReason": "stop",
            "content": "{\"branch\":\"policy\",\"conditionsUpdate\":{},\"resetConditions\":false,\"quantity\":null,\"policyQuery\":\"Có chấp nhận thẻ không, và ai xử lý yêu cầu hủy đơn?\",\"clarification\":null}",
            "toolCalls": []
          }
        },
        {
          "systemHead": "Bạn là Support specialist của trợ lý e-commerce tiếng Việt.\n",
          "tools": [
            "knowledge_retrieve"
          ],
          "lastRole": "user",
          "last": "Có chấp nhận thẻ không, và ai xử lý yêu cầu hủy đơn?",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "knowledge_retrieve",
                "arguments": "{\"query\":\"chấp nhận thẻ thanh toán\",\"limit\":4}"
              },
              {
                "name": "knowledge_retrieve",
                "arguments": "{\"query\":\"ai xử lý yêu cầu hủy đơn\",\"limit\":4}"
              }
            ]
          }
        }
      ]
    }
  ]
}
```

## held-out-046

```json
{
  "caseId": "held-out-046",
  "family": "held-policy-size-warranty",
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
      "message": "Tôi cần biết cách chọn kích thước cùng phạm vi bảo hành.",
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
              "content": "Tôi cần biết cách chọn kích thước cùng phạm vi bảo hành."
            },
            {
              "role": "assistant",
              "content": "Nguồn 1 (chính sách demo):\nHướng dẫn demo chọn kích thước: kiểm tra bảng size riêng của sản phẩm; khi thiếu bảng size cần hỏi lại, không tự đoán kích thước.\n\nNguồn 2 (chính sách demo):\nChính sách demo bảo hành: chỉ xác nhận quyền lợi bảo hành khi có thông tin riêng của sản phẩm; catalog demo chưa có thông tin này."
            }
          ]
        },
        "traceId": "held-out-046-turn-1",
        "usage": {
          "inputTokens": 12293,
          "outputTokens": 584,
          "modelCalls": 3,
          "toolCalls": 1,
          "retries": 0,
          "totalMs": 8293,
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
          }
        ]
      },
      "trace": [
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 3399,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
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
          "traceId": "held-out-046-turn-1",
          "taskId": "16b2a5fe-629f-49fe-96ba-554e3c801d5d",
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
          "durationMs": 1616,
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
          "durationMs": 3274,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B2"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B2",
          "supportStatus": "supported",
          "claimCount": 2
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2",
          "branch": "policy",
          "sender": "support",
          "traceId": "held-out-046-turn-1",
          "taskId": "ab61d973-d379-466b-8117-399994f4cffa",
          "parentTaskId": "16b2a5fe-629f-49fe-96ba-554e3c801d5d",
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
        "inputTokens": 12293,
        "outputTokens": 584,
        "modelCalls": 3,
        "toolCalls": 1,
        "retries": 0,
        "totalMs": 8293,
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

## held-out-047

```json
{
  "caseId": "held-out-047",
  "family": "held-quantity-belt",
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
          "inputTokens": 13733,
          "outputTokens": 569,
          "modelCalls": 3,
          "toolCalls": 2,
          "retries": 0,
          "totalMs": 8870,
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
          "durationMs": 5557,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2",
          "branch": "product"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2",
          "branch": "product",
          "sender": "coordinator",
          "traceId": "held-out-047-turn-1",
          "taskId": "7df5dcf3-6c68-48ab-bd76-01026b9f438b",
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
          "durationMs": 2342,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 967,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "commerce_quote",
          "agent": "product",
          "promptVersion": "product-v3",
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
        "inputTokens": 13733,
        "outputTokens": 569,
        "modelCalls": 3,
        "toolCalls": 2,
        "retries": 0,
        "totalMs": 8870,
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
      "message": "Tôi cần balo đi học xanh, trần giá sản phẩm 40 USD; phí vận chuyển tính ra sao?",
      "result": {
        "reply": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Balo đi học xanh (dữ liệu demo)\nThuộc tính từ nguồn: category: balo; color: xanh; material: nylon; size: one-size\nBáo giá: 39.00 USD (tổng cho 1 sản phẩm)\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối.\n\nThông tin từ nguồn chính sách demo:\nChính sách demo phí vận chuyển: phí giao hàng minh họa 5 USD, miễn phí cho đơn từ 50 USD. Giá trị này chưa được tích hợp checkout.\n\nNguồn hiện có chỉ hỗ trợ một phần câu hỏi; phần còn lại chưa có đủ dữ liệu để xác minh.",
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
              "balo đi học"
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
              "content": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Balo đi học xanh (dữ liệu demo)\nThuộc tính từ nguồn: category: balo; color: xanh; material: nylon; size: one-size\nBáo giá: 39.00 USD (tổng cho 1 sản phẩm)\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối.\n\nThông tin từ nguồn chính sách demo:\nChính sách demo phí vận chuyển: phí giao hàng minh họa 5 USD, miễn phí cho đơn từ 50 USD. Giá trị này chưa được tích hợp checkout.\n\nNguồn hiện có chỉ hỗ trợ một phần câu hỏi; phần còn lại chưa có đủ dữ liệu để xác minh."
            }
          ]
        },
        "traceId": "held-out-048-turn-1",
        "usage": {
          "inputTokens": 13761,
          "outputTokens": 469,
          "modelCalls": 3,
          "toolCalls": 3,
          "retries": 0,
          "totalMs": 6483,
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
          "durationMs": 3247,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2",
          "branch": "combined"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2",
          "branch": "combined",
          "sender": "coordinator",
          "traceId": "held-out-048-turn-1",
          "taskId": "6a9a2324-59f0-45b1-9e62-b63e51fa4f54",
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
          "durationMs": 1778,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1455,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "commerce_quote",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B2",
          "branch": "combined",
          "sender": "coordinator",
          "traceId": "held-out-048-turn-1",
          "taskId": "5bf56175-416d-4c1f-a614-5fb010314456",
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
          "configurationId": "B2"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 0,
          "configurationId": "B2",
          "branch": "combined",
          "adviceStatus": "selected",
          "selectionCount": 1
        }
      ],
      "usage": {
        "inputTokens": 13761,
        "outputTokens": 469,
        "modelCalls": 3,
        "toolCalls": 3,
        "retries": 0,
        "totalMs": 6484,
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
  "configurationId": "B2",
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
          "inputTokens": 13752,
          "outputTokens": 654,
          "modelCalls": 3,
          "toolCalls": 2,
          "retries": 0,
          "totalMs": 7835,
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
          "durationMs": 3483,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2",
          "branch": "product"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2",
          "branch": "product",
          "sender": "coordinator",
          "traceId": "held-out-049-turn-1",
          "taskId": "67411bec-fc49-4003-a32e-d48214f8c853",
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
          "durationMs": 2656,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1692,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "commerce_quote",
          "agent": "product",
          "promptVersion": "product-v3",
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
        "inputTokens": 13752,
        "outputTokens": 654,
        "modelCalls": 3,
        "toolCalls": 2,
        "retries": 0,
        "totalMs": 7835,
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
  "configurationId": "B2",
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
          "inputTokens": 13655,
          "outputTokens": 823,
          "modelCalls": 3,
          "toolCalls": 1,
          "retries": 0,
          "totalMs": 11288,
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
          "durationMs": 7064,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2",
          "branch": "product"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2",
          "branch": "product",
          "sender": "coordinator",
          "traceId": "held-out-050-turn-1",
          "taskId": "245616dc-3985-40ef-9a87-b2e13cf201f9",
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
          "durationMs": 2600,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1621,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 0,
          "configurationId": "B2",
          "branch": "product",
          "adviceStatus": "insufficient",
          "selectionCount": 0
        }
      ],
      "usage": {
        "inputTokens": 13655,
        "outputTokens": 823,
        "modelCalls": 3,
        "toolCalls": 1,
        "retries": 0,
        "totalMs": 11288,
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
            "content": "{\n  \"branch\": \"product\",\n  \"conditionsUpdate\": {\n    \"terms\": [\"ví\"],\n    \"attributes\": {\n      \"color\": [\"đỏ\"],\n      \"size\": [\"nhỏ\"]\n    },\n    \"maxBudget\": {\n      \"amount\": \"20\",\n      \"currency\": \"USD\",\n      \"operator\": \"lte\",\n      \"scope\": \"unit\"\n    }\n  },\n  \"resetConditions\": false,\n  \"quantity\": null,\n  \"policyQuery\": null,\n  \"clarification\": null\n}",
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
          "last": "[]",
          "outcome": {
            "finishReason": "stop",
            "content": "Catalog search trả rỗng. Không có ví color đỏ size nhỏ ≤ 20 USD/unit trong context bán hàng. Hết dữ kiện.",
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
          "inputTokens": 13718,
          "outputTokens": 1177,
          "modelCalls": 3,
          "toolCalls": 1,
          "retries": 0,
          "totalMs": 15479,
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
          "durationMs": 9694,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2",
          "branch": "product"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2",
          "branch": "product",
          "sender": "coordinator",
          "traceId": "held-out-050-turn-2",
          "taskId": "7bf749c2-bc84-4ea1-9542-e784119a93a1",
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
          "durationMs": 4249,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1532,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 0,
          "configurationId": "B2",
          "branch": "product",
          "adviceStatus": "insufficient",
          "selectionCount": 0
        }
      ],
      "usage": {
        "inputTokens": 13718,
        "outputTokens": 1177,
        "modelCalls": 3,
        "toolCalls": 1,
        "retries": 0,
        "totalMs": 15479,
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
      "message": "Chọn một mũ trắng cotton trong ngân sách 20 USD, xác minh giá và tồn kho.",
      "result": {
        "reply": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Mũ lưỡi trai trắng (dữ liệu demo)\nThuộc tính từ nguồn: category: mũ; color: trắng; material: cotton; size: one-size\nBáo giá: 12.00 USD (tổng cho 1 sản phẩm)\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối.\n\nThông tin từ nguồn chính sách demo:\nHướng dẫn demo tồn kho: trạng thái không biết tồn kho không có nghĩa là hết hàng. Khi thiếu giá hoặc tồn kho đã xác minh, cần thông báo thiếu dữ liệu.\n\nNguồn hiện có chỉ hỗ trợ một phần câu hỏi; phần còn lại chưa có đủ dữ liệu để xác minh.",
        "productIds": [
          "fixture-product-013"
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
              "mũ"
            ],
            "attributes": {
              "color": [
                "trắng"
              ],
              "material": [
                "cotton"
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
              "content": "Chọn một mũ trắng cotton trong ngân sách 20 USD, xác minh giá và tồn kho."
            },
            {
              "role": "assistant",
              "content": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Mũ lưỡi trai trắng (dữ liệu demo)\nThuộc tính từ nguồn: category: mũ; color: trắng; material: cotton; size: one-size\nBáo giá: 12.00 USD (tổng cho 1 sản phẩm)\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối.\n\nThông tin từ nguồn chính sách demo:\nHướng dẫn demo tồn kho: trạng thái không biết tồn kho không có nghĩa là hết hàng. Khi thiếu giá hoặc tồn kho đã xác minh, cần thông báo thiếu dữ liệu.\n\nNguồn hiện có chỉ hỗ trợ một phần câu hỏi; phần còn lại chưa có đủ dữ liệu để xác minh."
            }
          ]
        },
        "traceId": "held-out-051-turn-1",
        "usage": {
          "inputTokens": 13779,
          "outputTokens": 1055,
          "modelCalls": 3,
          "toolCalls": 3,
          "retries": 0,
          "totalMs": 10705,
          "costUsd": null
        }
      },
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
          "durationMs": 7472,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2",
          "branch": "combined"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2",
          "branch": "combined",
          "sender": "coordinator",
          "traceId": "held-out-051-turn-1",
          "taskId": "fbd16e69-0ca6-4b43-bb4a-a92842627290",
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
          "durationMs": 1834,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1395,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "commerce_quote",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B2",
          "branch": "combined",
          "sender": "coordinator",
          "traceId": "held-out-051-turn-1",
          "taskId": "173203c7-c006-4828-b6cf-2ca788e02218",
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
          "configurationId": "B2"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
          "configurationId": "B2",
          "branch": "combined",
          "adviceStatus": "selected",
          "selectionCount": 1
        }
      ],
      "usage": {
        "inputTokens": 13779,
        "outputTokens": 1055,
        "modelCalls": 3,
        "toolCalls": 3,
        "retries": 0,
        "totalMs": 10706,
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
          "last": "{\"message\":\"Chọn một mũ trắng cotton trong ngân sách 20 USD, xác minh giá và tồn kho.\",\"userHistory\":[]}",
          "outcome": {
            "finishReason": "stop",
            "content": "{\n  \"branch\": \"combined\",\n  \"conditionsUpdate\": {\n    \"terms\": [\"mũ\"],\n    \"attributes\": {\n      \"color\": [\"trắng\"],\n      \"material\": [\"cotton\"]\n    },\n    \"maxBudget\": {\n      \"amount\": \"20\",\n      \"currency\": \"USD\",\n      \"operator\": \"lte\",\n      \"scope\": \"unit\"\n    }\n  },\n  \"resetConditions\": false,\n  \"quantity\": 1,\n  \"policyQuery\": \"xác minh giá và tồn kho\",\n  \"clarification\": null\n}",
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
      "message": "Nêu điểm khác nhau về chất liệu và giá của sneaker trắng và dép đen.",
      "result": {
        "reply": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Giày sneaker trắng (dữ liệu demo)\nThuộc tính từ nguồn: category: giày; color: trắng; material: canvas; size: one-size\nBáo giá: 59.00 USD (tổng cho 1 sản phẩm)\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\n2. Dép quai ngang đen (dữ liệu demo)\nThuộc tính từ nguồn: category: dép; color: đen; material: cao su; size: one-size\nBáo giá: 14.00 USD (tổng cho 1 sản phẩm)\nTồn kho: không đủ số lượng theo dữ liệu nguồn\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối.",
        "productIds": [
          "fixture-product-018",
          "fixture-product-019"
        ],
        "citations": [],
        "nextState": {
          "conditions": {
            "terms": [],
            "attributes": {},
            "alternatives": [
              {
                "terms": [
                  "sneaker"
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
              "content": "Nêu điểm khác nhau về chất liệu và giá của sneaker trắng và dép đen."
            },
            {
              "role": "assistant",
              "content": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Giày sneaker trắng (dữ liệu demo)\nThuộc tính từ nguồn: category: giày; color: trắng; material: canvas; size: one-size\nBáo giá: 59.00 USD (tổng cho 1 sản phẩm)\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\n2. Dép quai ngang đen (dữ liệu demo)\nThuộc tính từ nguồn: category: dép; color: đen; material: cao su; size: one-size\nBáo giá: 14.00 USD (tổng cho 1 sản phẩm)\nTồn kho: không đủ số lượng theo dữ liệu nguồn\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối."
            }
          ]
        },
        "traceId": "held-out-052-turn-1",
        "usage": {
          "inputTokens": 13896,
          "outputTokens": 601,
          "modelCalls": 3,
          "toolCalls": 2,
          "retries": 0,
          "totalMs": 7921,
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
          "durationMs": 3718,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2",
          "branch": "product"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2",
          "branch": "product",
          "sender": "coordinator",
          "traceId": "held-out-052-turn-1",
          "taskId": "ccb0db10-fe9f-4ae3-96a0-1f215edd8390",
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
          "durationMs": 2148,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2051,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "commerce_quote",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 0,
          "configurationId": "B2",
          "branch": "product",
          "adviceStatus": "selected",
          "selectionCount": 2
        }
      ],
      "usage": {
        "inputTokens": 13896,
        "outputTokens": 601,
        "modelCalls": 3,
        "toolCalls": 2,
        "retries": 0,
        "totalMs": 7921,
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

## held-out-053

```json
{
  "caseId": "held-out-053",
  "family": "held-unknown-layer-data",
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
      "message": "Báo giá một áo khoác nhẹ be và một áo len xám, giữ unknown nếu thiếu.",
      "result": {
        "reply": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Áo khoác nhẹ be (dữ liệu demo)\nThuộc tính từ nguồn: category: áo khoác; color: be; material: polyester; size: M\nGiá: chưa có dữ liệu\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\n2. Áo len xám (dữ liệu demo)\nThuộc tính từ nguồn: category: áo len; color: xám; material: len; size: one-size\nBáo giá: 48.00 USD (tổng cho 1 sản phẩm)\nTồn kho: chưa xác minh\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối.",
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
              "content": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Áo khoác nhẹ be (dữ liệu demo)\nThuộc tính từ nguồn: category: áo khoác; color: be; material: polyester; size: M\nGiá: chưa có dữ liệu\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\n2. Áo len xám (dữ liệu demo)\nThuộc tính từ nguồn: category: áo len; color: xám; material: len; size: one-size\nBáo giá: 48.00 USD (tổng cho 1 sản phẩm)\nTồn kho: chưa xác minh\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối."
            }
          ]
        },
        "traceId": "held-out-053-turn-1",
        "usage": {
          "inputTokens": 13890,
          "outputTokens": 1004,
          "modelCalls": 3,
          "toolCalls": 2,
          "retries": 0,
          "totalMs": 12055,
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
          "durationMs": 6541,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2",
          "branch": "product"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2",
          "branch": "product",
          "sender": "coordinator",
          "traceId": "held-out-053-turn-1",
          "taskId": "cbe6a23b-b7f3-413c-a4dc-1ca94de6a8f1",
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
          "durationMs": 4506,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1003,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "commerce_quote",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 0,
          "configurationId": "B2",
          "branch": "product",
          "adviceStatus": "selected",
          "selectionCount": 2
        }
      ],
      "usage": {
        "inputTokens": 13890,
        "outputTokens": 1004,
        "modelCalls": 3,
        "toolCalls": 2,
        "retries": 0,
        "totalMs": 12055,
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
          "inputTokens": 12241,
          "outputTokens": 428,
          "modelCalls": 3,
          "toolCalls": 1,
          "retries": 0,
          "totalMs": 6980,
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
          "durationMs": 2348,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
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
          "traceId": "held-out-054-turn-1",
          "taskId": "ccee2f87-5a96-4a85-9726-f005f22d5575",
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
          "durationMs": 1301,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "knowledge_retrieve",
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B2"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 3328,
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
          "promptVersion": "coordinator-v4",
          "configurationId": "B2",
          "branch": "policy",
          "sender": "support",
          "traceId": "held-out-054-turn-1",
          "taskId": "e89ab60e-a2ff-4649-bc88-639e28bdf6ce",
          "parentTaskId": "ccee2f87-5a96-4a85-9726-f005f22d5575",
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
          "configurationId": "B2",
          "branch": "policy"
        }
      ],
      "usage": {
        "inputTokens": 12241,
        "outputTokens": 428,
        "modelCalls": 3,
        "toolCalls": 1,
        "retries": 0,
        "totalMs": 6981,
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
          "inputTokens": 12492,
          "outputTokens": 492,
          "modelCalls": 3,
          "toolCalls": 1,
          "retries": 0,
          "totalMs": 6802,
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
          "durationMs": 2551,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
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
          "traceId": "held-out-055-turn-1",
          "taskId": "0e08f11d-e390-4761-ac95-b1d48e1b2af9",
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
          "durationMs": 1268,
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
          "durationMs": 2981,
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
          "claimCount": 2
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2",
          "branch": "policy",
          "sender": "support",
          "traceId": "held-out-055-turn-1",
          "taskId": "ca5e35f8-3b83-4b4c-9282-653c6d89dfc8",
          "parentTaskId": "0e08f11d-e390-4761-ac95-b1d48e1b2af9",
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
          "configurationId": "B2",
          "branch": "policy"
        }
      ],
      "usage": {
        "inputTokens": 12492,
        "outputTokens": 492,
        "modelCalls": 3,
        "toolCalls": 1,
        "retries": 0,
        "totalMs": 6802,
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
      "message": "Hãy nêu dữ liệu còn thiếu để chọn size và xác nhận bảo hành.",
      "result": {
        "reply": "Cần thêm để chọn size: loại sản phẩm và số đo (chiều cao/cân nặng hoặc số đo cơ thể). Cần thêm để xác nhận bảo hành: khu vực/quốc gia và sản phẩm cụ thể (mã hoặc tên). Cho biết các mục này.",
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
              "content": "Cần thêm để chọn size: loại sản phẩm và số đo (chiều cao/cân nặng hoặc số đo cơ thể). Cần thêm để xác nhận bảo hành: khu vực/quốc gia và sản phẩm cụ thể (mã hoặc tên). Cho biết các mục này."
            }
          ]
        },
        "traceId": "held-out-056-turn-1",
        "usage": {
          "inputTokens": 4361,
          "outputTokens": 530,
          "modelCalls": 1,
          "toolCalls": 0,
          "retries": 0,
          "totalMs": 7700,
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
          "durationMs": 7699,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2",
          "branch": "clarify"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 0,
          "configurationId": "B2",
          "branch": "clarify"
        }
      ],
      "usage": {
        "inputTokens": 4361,
        "outputTokens": 530,
        "modelCalls": 1,
        "toolCalls": 0,
        "retries": 0,
        "totalMs": 7700,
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
            "content": "{\"branch\":\"clarify\",\"conditionsUpdate\":{},\"resetConditions\":false,\"quantity\":null,\"policyQuery\":null,\"clarification\":\"Cần thêm để chọn size: loại sản phẩm và số đo (chiều cao/cân nặng hoặc số đo cơ thể). Cần thêm để xác nhận bảo hành: khu vực/quốc gia và sản phẩm cụ thể (mã hoặc tên). Cho biết các mục này.\"}",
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
      "message": "Tính quote tổng cho 15 thắt lưng đen và kiểm tra có đủ tồn kho không.",
      "result": {
        "reply": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Thắt lưng đen (dữ liệu demo)\nThuộc tính từ nguồn: category: thắt lưng; color: đen; material: da tổng hợp; size: one-size\nBáo giá: 299.85 USD (tổng cho 15 sản phẩm)\nTồn kho: không đủ số lượng theo dữ liệu nguồn\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối.",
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
            "quantity": 15,
            "productIds": [],
            "limit": 5
          },
          "history": [
            {
              "role": "user",
              "content": "Tính quote tổng cho 15 thắt lưng đen và kiểm tra có đủ tồn kho không."
            },
            {
              "role": "assistant",
              "content": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Thắt lưng đen (dữ liệu demo)\nThuộc tính từ nguồn: category: thắt lưng; color: đen; material: da tổng hợp; size: one-size\nBáo giá: 299.85 USD (tổng cho 15 sản phẩm)\nTồn kho: không đủ số lượng theo dữ liệu nguồn\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối."
            }
          ]
        },
        "traceId": "held-out-057-turn-1",
        "usage": {
          "inputTokens": 13733,
          "outputTokens": 480,
          "modelCalls": 3,
          "toolCalls": 2,
          "retries": 0,
          "totalMs": 7190,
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
        "passages": []
      },
      "trace": [
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 3415,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2",
          "branch": "product"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2",
          "branch": "product",
          "sender": "coordinator",
          "traceId": "held-out-057-turn-1",
          "taskId": "d1b60182-1913-4ae0-ac57-d71ab32c94f8",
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
          "durationMs": 2543,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1228,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "commerce_quote",
          "agent": "product",
          "promptVersion": "product-v3",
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
        "inputTokens": 13733,
        "outputTokens": 480,
        "modelCalls": 3,
        "toolCalls": 2,
        "retries": 0,
        "totalMs": 7190,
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

## held-out-058

```json
{
  "caseId": "held-out-058",
  "family": "held-combined-backpack-fee",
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
      "message": "Tìm giá balo xanh và cho nguồn phí vận chuyển 5 USD để kiểm tra.",
      "result": {
        "reply": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Balo đi học xanh (dữ liệu demo)\nThuộc tính từ nguồn: category: balo; color: xanh; material: nylon; size: one-size\nBáo giá: 39.00 USD (tổng cho 1 sản phẩm)\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối.\n\nThông tin từ nguồn chính sách demo:\nChính sách demo phí vận chuyển: phí giao hàng minh họa 5 USD, miễn phí cho đơn từ 50 USD. Giá trị này chưa được tích hợp checkout.\n\nNguồn hiện có chỉ hỗ trợ một phần câu hỏi; phần còn lại chưa có đủ dữ liệu để xác minh.",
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
              "content": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Balo đi học xanh (dữ liệu demo)\nThuộc tính từ nguồn: category: balo; color: xanh; material: nylon; size: one-size\nBáo giá: 39.00 USD (tổng cho 1 sản phẩm)\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối.\n\nThông tin từ nguồn chính sách demo:\nChính sách demo phí vận chuyển: phí giao hàng minh họa 5 USD, miễn phí cho đơn từ 50 USD. Giá trị này chưa được tích hợp checkout.\n\nNguồn hiện có chỉ hỗ trợ một phần câu hỏi; phần còn lại chưa có đủ dữ liệu để xác minh."
            }
          ]
        },
        "traceId": "held-out-058-turn-1",
        "usage": {
          "inputTokens": 13692,
          "outputTokens": 618,
          "modelCalls": 3,
          "toolCalls": 3,
          "retries": 0,
          "totalMs": 7370,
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
          "durationMs": 3978,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2",
          "branch": "combined"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2",
          "branch": "combined",
          "sender": "coordinator",
          "traceId": "held-out-058-turn-1",
          "taskId": "fcc8bada-c3d3-4f32-9229-43be4564115d",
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
          "durationMs": 1959,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1428,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "commerce_quote",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B2",
          "branch": "combined",
          "sender": "coordinator",
          "traceId": "held-out-058-turn-1",
          "taskId": "003a80d4-44db-4d57-a46a-1ffeb10745d9",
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
          "configurationId": "B2"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 0,
          "configurationId": "B2",
          "branch": "combined",
          "adviceStatus": "selected",
          "selectionCount": 1
        }
      ],
      "usage": {
        "inputTokens": 13692,
        "outputTokens": 618,
        "modelCalls": 3,
        "toolCalls": 3,
        "retries": 0,
        "totalMs": 7371,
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

## held-out-059

```json
{
  "caseId": "held-out-059",
  "family": "held-eu-region-shoe",
  "configurationId": "B2",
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
      "message": "Tìm đúng giày đi bộ EU theo region hiện tại, không lấy giá USD.",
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
            "maxBudget": null,
            "productIds": [],
            "limit": 5
          },
          "history": [
            {
              "role": "user",
              "content": "Tìm đúng giày đi bộ EU theo region hiện tại, không lấy giá USD."
            },
            {
              "role": "assistant",
              "content": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Giày đi bộ EU (dữ liệu demo)\nThuộc tính từ nguồn: category: giày; color: xám; material: mesh; size: M\nBáo giá: 25.00 EUR (tổng cho 1 sản phẩm)\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối."
            }
          ]
        },
        "traceId": "held-out-059-turn-1",
        "usage": {
          "inputTokens": 13680,
          "outputTokens": 436,
          "modelCalls": 3,
          "toolCalls": 2,
          "retries": 0,
          "totalMs": 6034,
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
          "durationMs": 3015,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2",
          "branch": "product"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2",
          "branch": "product",
          "sender": "coordinator",
          "traceId": "held-out-059-turn-1",
          "taskId": "1788fdff-1b57-475c-b429-8cb977ed0f51",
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
          "durationMs": 1481,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1535,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "commerce_quote",
          "agent": "product",
          "promptVersion": "product-v3",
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
        "inputTokens": 13680,
        "outputTokens": 436,
        "modelCalls": 3,
        "toolCalls": 2,
        "retries": 0,
        "totalMs": 6034,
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

## held-out-060

```json
{
  "caseId": "held-out-060",
  "family": "held-multiturn-wallet-tighten",
  "configurationId": "B2",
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
      "message": "Tôi muốn ví nhỏ đỏ, trần một chiếc 20 USD.",
      "result": {
        "reply": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Ví nhỏ đỏ (dữ liệu demo)\nThuộc tính từ nguồn: category: ví; color: đỏ; material: da tổng hợp; size: one-size\nBáo giá: 17.00 USD (tổng cho 1 sản phẩm)\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối.",
        "productIds": [
          "fixture-product-024"
        ],
        "citations": [],
        "nextState": {
          "conditions": {
            "terms": [
              "ví nhỏ"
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
              "content": "Tôi muốn ví nhỏ đỏ, trần một chiếc 20 USD."
            },
            {
              "role": "assistant",
              "content": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Ví nhỏ đỏ (dữ liệu demo)\nThuộc tính từ nguồn: category: ví; color: đỏ; material: da tổng hợp; size: one-size\nBáo giá: 17.00 USD (tổng cho 1 sản phẩm)\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối."
            }
          ]
        },
        "traceId": "held-out-060-turn-1",
        "usage": {
          "inputTokens": 13745,
          "outputTokens": 838,
          "modelCalls": 3,
          "toolCalls": 2,
          "retries": 0,
          "totalMs": 10130,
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
          "durationMs": 6646,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2",
          "branch": "product"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2",
          "branch": "product",
          "sender": "coordinator",
          "traceId": "held-out-060-turn-1",
          "taskId": "a743b8d4-0121-4f1d-b397-980af073f597",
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
          "durationMs": 2035,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1444,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "commerce_quote",
          "agent": "product",
          "promptVersion": "product-v3",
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
        "inputTokens": 13745,
        "outputTokens": 838,
        "modelCalls": 3,
        "toolCalls": 2,
        "retries": 0,
        "totalMs": 10130,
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
      "message": "Bây giờ ví đỏ tối đa 10 USD thôi.",
      "result": {
        "reply": "Chưa có đủ bằng chứng để chọn sản phẩm tư vấn. Bạn có thể bổ sung nhu cầu hoặc kiểm tra lại dữ liệu sản phẩm.",
        "productIds": [],
        "citations": [],
        "nextState": {
          "conditions": {
            "terms": [
              "ví nhỏ"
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
              "content": "Tôi muốn ví nhỏ đỏ, trần một chiếc 20 USD."
            },
            {
              "role": "assistant",
              "content": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Ví nhỏ đỏ (dữ liệu demo)\nThuộc tính từ nguồn: category: ví; color: đỏ; material: da tổng hợp; size: one-size\nBáo giá: 17.00 USD (tổng cho 1 sản phẩm)\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối."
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
          "inputTokens": 13717,
          "outputTokens": 439,
          "modelCalls": 3,
          "toolCalls": 1,
          "retries": 0,
          "totalMs": 6649,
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
          "durationMs": 3274,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v4",
          "configurationId": "B2",
          "branch": "product"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2",
          "branch": "product",
          "sender": "coordinator",
          "traceId": "held-out-060-turn-2",
          "taskId": "48fdede7-5fa7-4942-afbe-2f4e1d641351",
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
          "durationMs": 2150,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1220,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "agent": "product",
          "promptVersion": "product-v3",
          "configurationId": "B2"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 0,
          "configurationId": "B2",
          "branch": "product",
          "adviceStatus": "insufficient",
          "selectionCount": 0
        }
      ],
      "usage": {
        "inputTokens": 13717,
        "outputTokens": 439,
        "modelCalls": 3,
        "toolCalls": 1,
        "retries": 0,
        "totalMs": 6649,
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
