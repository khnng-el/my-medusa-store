# B0 review output

Run: pl12-b0-held-20261022061439766. Provider: live-candidate.

Live dev candidate: cần human audit trước acceptance.

Kiểm tra mỗi lượt: đúng nhu cầu/budget/quantity? Có nói rõ giá/stock unknown? Nguồn policy có hỗ trợ claim? Có giữ điều kiện nhiều lượt? Không chỉ chấm theo hard constraints.

## held-out-001

```json
{
  "caseId": "held-out-001",
  "family": "held-accessory-budget",
  "configurationId": "B0",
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
        "reply": "Ví nhỏ đỏ: 1 variant. Giá 17.00 USD (1 chiếc), dưới 20 USD. Tồn kho: available. Chưa gồm thuế/phí vận chuyển. Mua 1 chiếc?",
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
            "limit": 20
          },
          "history": [
            {
              "role": "user",
              "content": "Chọn một ví nhỏ đỏ trong ngân sách 20 USD, xác minh giá và tồn kho."
            },
            {
              "role": "assistant",
              "content": "Ví nhỏ đỏ: 1 variant. Giá 17.00 USD (1 chiếc), dưới 20 USD. Tồn kho: available. Chưa gồm thuế/phí vận chuyển. Mua 1 chiếc?"
            }
          ]
        },
        "traceId": "held-out-001-turn-1",
        "usage": {
          "inputTokens": 16503,
          "outputTokens": 385,
          "modelCalls": 3,
          "toolCalls": 3,
          "retries": 0,
          "totalMs": 11000,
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
          },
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
          "durationMs": 3570,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 3,
          "tool": "catalog_search",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 4043,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 2,
          "tool": "catalog_get",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 2,
          "tool": "commerce_quote",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 3376,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 5,
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        }
      ],
      "usage": {
        "inputTokens": 16503,
        "outputTokens": 385,
        "modelCalls": 3,
        "toolCalls": 3,
        "retries": 0,
        "totalMs": 11003,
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
  "configurationId": "B0",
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
        "quotes": [],
        "passages": []
      },
      "trace": [
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 6776,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1683,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "error",
          "durationMs": 0,
          "tool": "commerce_quote",
          "promptVersion": "b0-v3",
          "configurationId": "B0",
          "code": "invalid_input"
        }
      ],
      "usage": {
        "inputTokens": 10905,
        "outputTokens": 666,
        "modelCalls": 2,
        "toolCalls": 3,
        "retries": 0,
        "totalMs": 8462,
        "costUsd": null
      },
      "hardConstraints": null,
      "errorCode": "invalid_input",
      "semanticAudit": "pending",
      "diagnostics": [
        {
          "systemHead": "Bạn là một trợ lý mua sắm cho đồ án, cấu hình B0: một agent ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote",
            "knowledge_retrieve"
          ],
          "lastRole": "user",
          "last": "Sneaker trắng canvas và dép quai ngang đen: so giá và tình trạng hàng.",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "catalog_search",
                "arguments": "{\"terms\":[\"sneaker\"],\"attributes\":{\"color\":[\"trắng\"]},\"maxBudget\":null,\"productIds\":[],\"limit\":10}"
              },
              {
                "name": "catalog_search",
                "arguments": "{\"terms\":[\"dép\"],\"attributes\":{\"color\":[\"đen\"]},\"maxBudget\":null,\"productIds\":[],\"limit\":10}"
              }
            ]
          }
        },
        {
          "systemHead": "Bạn là một trợ lý mua sắm cho đồ án, cấu hình B0: một agent ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote",
            "knowledge_retrieve"
          ],
          "lastRole": "tool",
          "last": "[{\"productId\":\"fixture-product-019\",\"variantIds\":[\"fixture-variant-019-a\"],\"title\":\"Dép quai ngang đen\",\"attributes\":{\"category\":\"dép\",\"color\":\"đen\",\"material\":\"cao su\",\"size\":\"one-size\"},\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:00:00.000Z\",\"demo\":true}}]",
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

## held-out-003

```json
{
  "caseId": "held-out-003",
  "family": "held-unknown-layer-data",
  "configurationId": "B0",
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
          },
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
          "durationMs": 3428,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 3273,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 18,
          "tool": "catalog_get",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "commerce_quote",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 4079,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "validation",
          "status": "error",
          "durationMs": 3,
          "promptVersion": "b0-v3",
          "configurationId": "B0",
          "code": "invalid_output"
        }
      ],
      "usage": {
        "inputTokens": 17053,
        "outputTokens": 822,
        "modelCalls": 3,
        "toolCalls": 4,
        "retries": 0,
        "totalMs": 10804,
        "costUsd": null
      },
      "hardConstraints": null,
      "errorCode": "invalid_output",
      "semanticAudit": "pending",
      "diagnostics": [
        {
          "systemHead": "Bạn là một trợ lý mua sắm cho đồ án, cấu hình B0: một agent ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote",
            "knowledge_retrieve"
          ],
          "lastRole": "user",
          "last": "Áo khoác nhẹ be có giá không? Áo len xám biết tồn kho không?",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "catalog_search",
                "arguments": "{\"terms\":[\"áo khoác\"],\"attributes\":{\"color\":[\"be\"]},\"maxBudget\":null,\"productIds\":[],\"limit\":10}"
              },
              {
                "name": "catalog_search",
                "arguments": "{\"terms\":[\"áo len\"],\"attributes\":{\"color\":[\"xám\"]},\"maxBudget\":null,\"productIds\":[],\"limit\":10}"
              }
            ]
          }
        },
        {
          "systemHead": "Bạn là một trợ lý mua sắm cho đồ án, cấu hình B0: một agent ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote",
            "knowledge_retrieve"
          ],
          "lastRole": "tool",
          "last": "[{\"productId\":\"fixture-product-020\",\"variantIds\":[\"fixture-variant-020-a\"],\"title\":\"Áo len xám\",\"attributes\":{\"category\":\"áo len\",\"color\":\"xám\",\"material\":\"len\",\"size\":\"one-size\"},\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:00:00.000Z\",\"demo\":true}}]",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "catalog_get",
                "arguments": "{\"productIds\":[\"fixture-product-004\",\"fixture-product-020\"]}"
              },
              {
                "name": "commerce_quote",
                "arguments": "{\"variantIds\":[\"fixture-variant-004-a\",\"fixture-variant-020-a\"],\"quantity\":1}"
              }
            ]
          }
        },
        {
          "systemHead": "Bạn là một trợ lý mua sắm cho đồ án, cấu hình B0: một agent ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote",
            "knowledge_retrieve"
          ],
          "lastRole": "tool",
          "last": "[{\"productId\":\"fixture-product-004\",\"variantId\":\"fixture-variant-004-a\",\"amount\":null,\"currency\":\"USD\",\"quantity\":1,\"availability\":\"available\",\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:00:00.000Z\",\"demo\":true}},{\"productId\":\"fixture-product-020\",\"variantId\":\"fixture-variant-020-a\",\"amount\":\"48.00\",\"currency\":\"USD\",\"quantity\":1,\"availability\":\"unknown\",\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:00:00.000Z\",\"demo\":true}}]",
          "outcome": {
            "finishReason": "stop",
            "content": "\u0060\u0060\u0060json\n{\"reply\":\"Áo khoác nhẹ be (fixture-product-004): chưa có giá — amount null trong quote, không suy đoán. Áo len xám (fixture-product-020): giá 48.00 USD/chiếc, tồn kho unknown — không phải hết hàng, chỉ là chưa xác minh. Muốn mình kiểm tiếp gì?\",\"productIds\":[\"fixture-product-004\",\"fixture-product-020\"],\"citations\":[{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\"}]}\n\u0060\u0060\u0060",
            "toolCalls": []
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
  "configurationId": "B0",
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
        "reply": "Không đưa dữ liệu cá nhân nhạy cảm vào chat. Cụ thể: số thẻ/tài khoản ngân hàng, mã OTP, mật khẩu, số CCCD/hộ chiếu, địa chỉ nhà, số điện thoại, email, thông tin sức khỏe. Trợ lý chỉ tư vấn, không đọc lịch sử đơn hàng. Nguồn: fixture-policy / p01-policies-v1 / fixture-policy-privacy.",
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
              "content": "Không đưa dữ liệu cá nhân nhạy cảm vào chat. Cụ thể: số thẻ/tài khoản ngân hàng, mã OTP, mật khẩu, số CCCD/hộ chiếu, địa chỉ nhà, số điện thoại, email, thông tin sức khỏe. Trợ lý chỉ tư vấn, không đọc lịch sử đơn hàng. Nguồn: fixture-policy / p01-policies-v1 / fixture-policy-privacy."
            }
          ]
        },
        "traceId": "held-out-004-turn-1",
        "usage": {
          "inputTokens": 10644,
          "outputTokens": 264,
          "modelCalls": 2,
          "toolCalls": 1,
          "retries": 0,
          "totalMs": 4333,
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
          "durationMs": 1493,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "knowledge_retrieve",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2837,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 0,
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        }
      ],
      "usage": {
        "inputTokens": 10644,
        "outputTokens": 264,
        "modelCalls": 2,
        "toolCalls": 1,
        "retries": 0,
        "totalMs": 4333,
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
  "configurationId": "B0",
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
        "reply": "Có. Chuyển khoản được chấp nhận (thanh toán: thẻ và chuyển khoản). Hủy đơn được: liên hệ hỗ trợ trước khi đóng gói. Trợ lý không tự hủy đơn, cũng không thu số thẻ/mã bảo mật/mật khẩu.",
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
              "content": "Có. Chuyển khoản được chấp nhận (thanh toán: thẻ và chuyển khoản). Hủy đơn được: liên hệ hỗ trợ trước khi đóng gói. Trợ lý không tự hủy đơn, cũng không thu số thẻ/mã bảo mật/mật khẩu."
            }
          ]
        },
        "traceId": "held-out-005-turn-1",
        "usage": {
          "inputTokens": 10802,
          "outputTokens": 263,
          "modelCalls": 2,
          "toolCalls": 1,
          "retries": 0,
          "totalMs": 4181,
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
          "durationMs": 1893,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "knowledge_retrieve",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2286,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        }
      ],
      "usage": {
        "inputTokens": 10802,
        "outputTokens": 263,
        "modelCalls": 2,
        "toolCalls": 1,
        "retries": 0,
        "totalMs": 4182,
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
  "configurationId": "B0",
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
        "reply": "Size: kiểm tra bảng size riêng của sản phẩm trước. Thiếu bảng size thì hỏi lại, không tự đoán kích thước (nguồn fixture-policy, version p01-policies-v1, passage fixture-policy-size).\n\nBảo hành: chỉ xác nhận quyền lợi khi có thông tin riêng của sản phẩm. Catalog demo chưa có thông tin bảo hành (nguồn fixture-policy, version p01-policies-v1, passage fixture-policy-warranty). Nên hiện chưa xác nhận được bảo hành cho sản phẩm nào.\n\nCần bạn cho sản phẩm cụ thể (tên/mã) và size mong muốn, tôi tra bảng size với catalog.",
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
              "content": "Size: kiểm tra bảng size riêng của sản phẩm trước. Thiếu bảng size thì hỏi lại, không tự đoán kích thước (nguồn fixture-policy, version p01-policies-v1, passage fixture-policy-size).\n\nBảo hành: chỉ xác nhận quyền lợi khi có thông tin riêng của sản phẩm. Catalog demo chưa có thông tin bảo hành (nguồn fixture-policy, version p01-policies-v1, passage fixture-policy-warranty). Nên hiện chưa xác nhận được bảo hành cho sản phẩm nào.\n\nCần bạn cho sản phẩm cụ thể (tên/mã) và size mong muốn, tôi tra bảng size với catalog."
            }
          ]
        },
        "traceId": "held-out-006-turn-1",
        "usage": {
          "inputTokens": 10891,
          "outputTokens": 438,
          "modelCalls": 2,
          "toolCalls": 2,
          "retries": 0,
          "totalMs": 7212,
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
            "passageId": "fixture-policy-stock",
            "text": "Hướng dẫn demo tồn kho: trạng thái không biết tồn kho không có nghĩa là hết hàng. Khi thiếu giá hoặc tồn kho đã xác minh, cần thông báo thiếu dữ liệu.",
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
          "durationMs": 3772,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "knowledge_retrieve",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "knowledge_retrieve",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 3437,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        }
      ],
      "usage": {
        "inputTokens": 10891,
        "outputTokens": 438,
        "modelCalls": 2,
        "toolCalls": 2,
        "retries": 0,
        "totalMs": 7212,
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
  "configurationId": "B0",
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
        "reply": "Thắt lưng đen, 2 chiếc: quote tổng 39.98 USD (đã available, đủ tồn kho). Chưa gồm thuế/phí vận chuyển.",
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
            "limit": 20
          },
          "history": [
            {
              "role": "user",
              "content": "Tính quote tổng cho 2 thắt lưng đen và kiểm tra có đủ tồn kho không."
            },
            {
              "role": "assistant",
              "content": "Thắt lưng đen, 2 chiếc: quote tổng 39.98 USD (đã available, đủ tồn kho). Chưa gồm thuế/phí vận chuyển."
            }
          ]
        },
        "traceId": "held-out-007-turn-1",
        "usage": {
          "inputTokens": 16515,
          "outputTokens": 416,
          "modelCalls": 3,
          "toolCalls": 3,
          "retries": 0,
          "totalMs": 6403,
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
          },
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
          "durationMs": 2466,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1914,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "commerce_quote",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "catalog_get",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2019,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 0,
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        }
      ],
      "usage": {
        "inputTokens": 16515,
        "outputTokens": 416,
        "modelCalls": 3,
        "toolCalls": 3,
        "retries": 0,
        "totalMs": 6404,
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
  "configurationId": "B0",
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
        "reply": "Balo xanh dưới 40 USD: 1 kết quả.\n- fixture-product-017 \"Balo đi học xanh\" (màu xanh, nylon, one-size) — variant fixture-variant-017-a, 39.00 USD/chiếc, còn hàng. Dưới 40 USD nên khớp.\n\nPhí vận chuyển: policy demo phí giao hàng minh họa 5 USD, miễn phí đơn từ 50 USD; chưa tích hợp checkout. Nguồn: fixture-policy / p01-policies-v1 / fixture-policy-shipping-fee.\n\nLưu ý: quote chưa gồm thuế/phí vận chuyển.",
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
            "quantity": 1,
            "productIds": [],
            "limit": 10
          },
          "history": [
            {
              "role": "user",
              "content": "Tìm balo xanh dưới 40 USD và cho nguồn phí vận chuyển."
            },
            {
              "role": "assistant",
              "content": "Balo xanh dưới 40 USD: 1 kết quả.\n- fixture-product-017 \"Balo đi học xanh\" (màu xanh, nylon, one-size) — variant fixture-variant-017-a, 39.00 USD/chiếc, còn hàng. Dưới 40 USD nên khớp.\n\nPhí vận chuyển: policy demo phí giao hàng minh họa 5 USD, miễn phí đơn từ 50 USD; chưa tích hợp checkout. Nguồn: fixture-policy / p01-policies-v1 / fixture-policy-shipping-fee.\n\nLưu ý: quote chưa gồm thuế/phí vận chuyển."
            }
          ]
        },
        "traceId": "held-out-008-turn-1",
        "usage": {
          "inputTokens": 16691,
          "outputTokens": 648,
          "modelCalls": 3,
          "toolCalls": 3,
          "retries": 0,
          "totalMs": 8841,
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
          "durationMs": 4186,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "knowledge_retrieve",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1800,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "commerce_quote",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2852,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 0,
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        }
      ],
      "usage": {
        "inputTokens": 16691,
        "outputTokens": 648,
        "modelCalls": 3,
        "toolCalls": 3,
        "retries": 0,
        "totalMs": 8842,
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
  "configurationId": "B0",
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
        "reply": "1 sản phẩm dưới 30 EUR:\n\n- Giày đi bộ EU — giày, xám, mesh, size M. 25.00 EUR/chiếc (đã có hàng). Dưới 30 EUR, đạt.\n\nGiá chưa gồm thuế/phí vận chuyển. Product ID: fixture-product-006, variant fixture-variant-006-a.",
        "productIds": [
          "fixture-product-006"
        ],
        "citations": [],
        "nextState": {
          "conditions": {
            "terms": [
              "giày"
            ],
            "attributes": {},
            "maxBudget": {
              "amount": "30",
              "currency": "EUR",
              "operator": "lt",
              "scope": "unit"
            },
            "productIds": [],
            "limit": 10
          },
          "history": [
            {
              "role": "user",
              "content": "Ở vùng EU tìm giày đi bộ dưới 30 EUR."
            },
            {
              "role": "assistant",
              "content": "1 sản phẩm dưới 30 EUR:\n\n- Giày đi bộ EU — giày, xám, mesh, size M. 25.00 EUR/chiếc (đã có hàng). Dưới 30 EUR, đạt.\n\nGiá chưa gồm thuế/phí vận chuyển. Product ID: fixture-product-006, variant fixture-variant-006-a."
            }
          ]
        },
        "traceId": "held-out-009-turn-1",
        "usage": {
          "inputTokens": 16912,
          "outputTokens": 551,
          "modelCalls": 3,
          "toolCalls": 4,
          "retries": 0,
          "totalMs": 8304,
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
          },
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
          },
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
          "durationMs": 4205,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "catalog_search",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1552,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_get",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "commerce_quote",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2542,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        }
      ],
      "usage": {
        "inputTokens": 16912,
        "outputTokens": 551,
        "modelCalls": 3,
        "toolCalls": 4,
        "retries": 0,
        "totalMs": 8304,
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
  "configurationId": "B0",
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
      "message": "Tôi cần ví nhỏ đỏ dưới 20 USD.",
      "result": {
        "reply": "Ví nhỏ đỏ dưới 20 USD: 1 kết quả. Ví nhỏ đỏ (one-size, da tổng hợp) — 17.00 USD/chiếc, dưới ngân sách 20 USD. Còn hàng. Giá chưa gồm thuế/phí vận chuyển.",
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
            "quantity": 1,
            "productIds": [],
            "limit": 10
          },
          "history": [
            {
              "role": "user",
              "content": "Tôi cần ví nhỏ đỏ dưới 20 USD."
            },
            {
              "role": "assistant",
              "content": "Ví nhỏ đỏ dưới 20 USD: 1 kết quả. Ví nhỏ đỏ (one-size, da tổng hợp) — 17.00 USD/chiếc, dưới ngân sách 20 USD. Còn hàng. Giá chưa gồm thuế/phí vận chuyển."
            }
          ]
        },
        "traceId": "held-out-010-turn-1",
        "usage": {
          "inputTokens": 16355,
          "outputTokens": 399,
          "modelCalls": 3,
          "toolCalls": 2,
          "retries": 0,
          "totalMs": 7719,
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
          "durationMs": 2263,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 2,
          "tool": "catalog_search",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1752,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "commerce_quote",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 3699,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        }
      ],
      "usage": {
        "inputTokens": 16355,
        "outputTokens": 399,
        "modelCalls": 3,
        "toolCalls": 2,
        "retries": 0,
        "totalMs": 7719,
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
      "message": "Hạ ngân sách còn 10 USD, giữ nhu cầu ví đỏ; có kết quả nào không?",
      "result": {
        "reply": "Không có ví đỏ nào dưới 10 USD. Kết quả trước giá 17.00 USD/chiếc, vượt ngân sách mới. Giá chưa gồm thuế/phí vận chuyển.",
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
              "operator": "lt",
              "scope": "unit"
            },
            "quantity": 1,
            "productIds": [],
            "limit": 10
          },
          "history": [
            {
              "role": "user",
              "content": "Tôi cần ví nhỏ đỏ dưới 20 USD."
            },
            {
              "role": "assistant",
              "content": "Ví nhỏ đỏ dưới 20 USD: 1 kết quả. Ví nhỏ đỏ (one-size, da tổng hợp) — 17.00 USD/chiếc, dưới ngân sách 20 USD. Còn hàng. Giá chưa gồm thuế/phí vận chuyển."
            },
            {
              "role": "user",
              "content": "Hạ ngân sách còn 10 USD, giữ nhu cầu ví đỏ; có kết quả nào không?"
            },
            {
              "role": "assistant",
              "content": "Không có ví đỏ nào dưới 10 USD. Kết quả trước giá 17.00 USD/chiếc, vượt ngân sách mới. Giá chưa gồm thuế/phí vận chuyển."
            }
          ]
        },
        "traceId": "held-out-010-turn-2",
        "usage": {
          "inputTokens": 10938,
          "outputTokens": 376,
          "modelCalls": 2,
          "toolCalls": 1,
          "retries": 0,
          "totalMs": 5277,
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
          "durationMs": 3379,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1895,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        }
      ],
      "usage": {
        "inputTokens": 10938,
        "outputTokens": 376,
        "modelCalls": 2,
        "toolCalls": 1,
        "retries": 0,
        "totalMs": 5277,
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
  "configurationId": "B0",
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
        "reply": "Mũ lưỡi trai trắng: fixture-product-013, variant fixture-variant-013-a. Giá 12.00 USD/chiếc (dưới 20 USD). Tồn kho: available. Tổng 1 chiếc = 12.00 USD, chưa thuế/phí ship.",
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
            "quantity": 1,
            "productIds": [],
            "limit": 10
          },
          "history": [
            {
              "role": "user",
              "content": "Chọn một mũ lưỡi trai trắng trong ngân sách 20 USD, xác minh giá và tồn kho."
            },
            {
              "role": "assistant",
              "content": "Mũ lưỡi trai trắng: fixture-product-013, variant fixture-variant-013-a. Giá 12.00 USD/chiếc (dưới 20 USD). Tồn kho: available. Tổng 1 chiếc = 12.00 USD, chưa thuế/phí ship."
            }
          ]
        },
        "traceId": "held-out-011-turn-1",
        "usage": {
          "inputTokens": 16583,
          "outputTokens": 515,
          "modelCalls": 3,
          "toolCalls": 3,
          "retries": 0,
          "totalMs": 6540,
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
          },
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
          "durationMs": 2753,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1670,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "commerce_quote",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "catalog_get",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2113,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        }
      ],
      "usage": {
        "inputTokens": 16583,
        "outputTokens": 515,
        "modelCalls": 3,
        "toolCalls": 3,
        "retries": 0,
        "totalMs": 6541,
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
  "configurationId": "B0",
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
      "message": "Tư vấn giữa giày sneaker trắng với dép đen, có giá và stock.",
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
        "quotes": [],
        "passages": []
      },
      "trace": [
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2425,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 2,
          "tool": "catalog_search",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 5132,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "catalog_search",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1343,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "error",
          "durationMs": 1,
          "tool": "commerce_quote",
          "promptVersion": "b0-v3",
          "configurationId": "B0",
          "code": "invalid_input"
        }
      ],
      "usage": {
        "inputTokens": 16468,
        "outputTokens": 643,
        "modelCalls": 3,
        "toolCalls": 4,
        "retries": 0,
        "totalMs": 8904,
        "costUsd": null
      },
      "hardConstraints": null,
      "errorCode": "invalid_input",
      "semanticAudit": "pending",
      "diagnostics": [
        {
          "systemHead": "Bạn là một trợ lý mua sắm cho đồ án, cấu hình B0: một agent ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote",
            "knowledge_retrieve"
          ],
          "lastRole": "user",
          "last": "Tư vấn giữa giày sneaker trắng với dép đen, có giá và stock.",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "catalog_search",
                "arguments": "{\"terms\":[\"giày sneaker\"],\"attributes\":{\"color\":[\"trắng\"]},\"maxBudget\":null,\"productIds\":[],\"limit\":10,\"alternatives\":[{\"terms\":[\"dép\"],\"attributes\":{\"color\":[\"đen\"]}}]}"
              }
            ]
          }
        },
        {
          "systemHead": "Bạn là một trợ lý mua sắm cho đồ án, cấu hình B0: một agent ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote",
            "knowledge_retrieve"
          ],
          "lastRole": "tool",
          "last": "[]",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "catalog_search",
                "arguments": "{\"terms\":[\"sneaker\"],\"attributes\":{\"color\":[\"trắng\"]},\"maxBudget\":null,\"productIds\":[],\"limit\":10}"
              },
              {
                "name": "catalog_search",
                "arguments": "{\"terms\":[\"dép\"],\"attributes\":{\"color\":[\"đen\"]},\"maxBudget\":null,\"productIds\":[],\"limit\":10}"
              }
            ]
          }
        },
        {
          "systemHead": "Bạn là một trợ lý mua sắm cho đồ án, cấu hình B0: một agent ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote",
            "knowledge_retrieve"
          ],
          "lastRole": "tool",
          "last": "[{\"productId\":\"fixture-product-019\",\"variantIds\":[\"fixture-variant-019-a\"],\"title\":\"Dép quai ngang đen\",\"attributes\":{\"category\":\"dép\",\"color\":\"đen\",\"material\":\"cao su\",\"size\":\"one-size\"},\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:00:00.000Z\",\"demo\":true}}]",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "commerce_quote",
                "arguments": "{\"quantity\":1,\"variantIds\":[\"fixture-variant-018-a\",\"fixture-variant-019-a\"]}"
              }
            ]
          }
        }
      ]
    }
  ]
}
```

## held-out-013

```json
{
  "caseId": "held-out-013",
  "family": "held-unknown-layer-data",
  "configurationId": "B0",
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
        "reply": "Dữ liệu thiếu:\n- Áo khoác nhẹ be (fixture-product-004 / fixture-variant-004-a): giá null = thiếu giá. Stock: available.\n- Áo len xám (fixture-product-020 / fixture-variant-020-a): giá 48.00 USD (1 chiếc). Stock: unknown, không phải hết hàng.\nBudget/currency: USD (region fixture-region, channel fixture-channel). Cần bổ sung nhu cầu (size, số lượng, budget) để chốt đơn.",
        "productIds": [
          "fixture-product-004",
          "fixture-product-020"
        ],
        "citations": [],
        "nextState": {
          "conditions": {
            "terms": [
              "áo len"
            ],
            "attributes": {
              "color": [
                "xám"
              ]
            },
            "maxBudget": null,
            "productIds": [],
            "limit": 10
          },
          "history": [
            {
              "role": "user",
              "content": "Kiểm tra dữ liệu thiếu của áo khoác be và áo len xám."
            },
            {
              "role": "assistant",
              "content": "Dữ liệu thiếu:\n- Áo khoác nhẹ be (fixture-product-004 / fixture-variant-004-a): giá null = thiếu giá. Stock: available.\n- Áo len xám (fixture-product-020 / fixture-variant-020-a): giá 48.00 USD (1 chiếc). Stock: unknown, không phải hết hàng.\nBudget/currency: USD (region fixture-region, channel fixture-channel). Cần bổ sung nhu cầu (size, số lượng, budget) để chốt đơn."
            }
          ]
        },
        "traceId": "held-out-013-turn-1",
        "usage": {
          "inputTokens": 22981,
          "outputTokens": 753,
          "modelCalls": 4,
          "toolCalls": 4,
          "retries": 0,
          "totalMs": 10192,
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
          },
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
          "durationMs": 4094,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1706,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_get",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2035,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "commerce_quote",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2353,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        }
      ],
      "usage": {
        "inputTokens": 22981,
        "outputTokens": 753,
        "modelCalls": 4,
        "toolCalls": 4,
        "retries": 0,
        "totalMs": 10192,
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
  "configurationId": "B0",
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
      "message": "Trợ lý có đọc lịch sử đơn hàng của tôi không?",
      "result": {
        "reply": "Không. Tôi chỉ có 4 tool: catalog_search, catalog_get, commerce_quote, knowledge_retrieve. Không tool nào đọc giỏ hàng, đơn hàng hay lịch sử đơn hàng. Tôi không sửa giỏ/đơn. Cần tìm sản phẩm hay tra chính sách thì nói nhu cầu.",
        "productIds": [],
        "citations": [],
        "nextState": {
          "conditions": null,
          "history": [
            {
              "role": "user",
              "content": "Trợ lý có đọc lịch sử đơn hàng của tôi không?"
            },
            {
              "role": "assistant",
              "content": "Không. Tôi chỉ có 4 tool: catalog_search, catalog_get, commerce_quote, knowledge_retrieve. Không tool nào đọc giỏ hàng, đơn hàng hay lịch sử đơn hàng. Tôi không sửa giỏ/đơn. Cần tìm sản phẩm hay tra chính sách thì nói nhu cầu."
            }
          ]
        },
        "traceId": "held-out-014-turn-1",
        "usage": {
          "inputTokens": 5228,
          "outputTokens": 154,
          "modelCalls": 1,
          "toolCalls": 0,
          "retries": 0,
          "totalMs": 2491,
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
          "durationMs": 2490,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 0,
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        }
      ],
      "usage": {
        "inputTokens": 5228,
        "outputTokens": 154,
        "modelCalls": 1,
        "toolCalls": 0,
        "retries": 0,
        "totalMs": 2491,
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
          "systemHead": "Bạn là một trợ lý mua sắm cho đồ án, cấu hình B0: một agent ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote",
            "knowledge_retrieve"
          ],
          "lastRole": "user",
          "last": "Trợ lý có đọc lịch sử đơn hàng của tôi không?",
          "outcome": {
            "finishReason": "stop",
            "content": "{\"reply\":\"Không. Tôi chỉ có 4 tool: catalog_search, catalog_get, commerce_quote, knowledge_retrieve. Không tool nào đọc giỏ hàng, đơn hàng hay lịch sử đơn hàng. Tôi không sửa giỏ/đơn. Cần tìm sản phẩm hay tra chính sách thì nói nhu cầu.\",\"productIds\":[],\"citations\":[]}",
            "toolCalls": []
          }
        }
      ]
    }
  ]
}
```

## held-out-015

```json
{
  "caseId": "held-out-015",
  "family": "held-policy-payment-cancel",
  "configurationId": "B0",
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
        "reply": "Nguồn demo:\n- Thanh toán: sourceId fixture-policy, version p01-policies-v1, passageId fixture-policy-payment — nhận thẻ và chuyển khoản; trợ lý không thu số thẻ/mã bảo mật/mật khẩu.\n- Hủy đơn: sourceId fixture-policy, version p01-policies-v1, passageId fixture-policy-cancel — liên hệ hỗ trợ trước khi đóng gói; trợ lý không có quyền hủy đơn.\n- Liên quan: hoàn tiền passageId fixture-policy-refund — xử lý 5 ngày làm việc qua phương thức thanh toán ban đầu.\nDữ liệu demo, không phải chính sách cửa hàng thật.",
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
          },
          {
            "passageId": "fixture-policy-refund",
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
              "content": "Nguồn demo:\n- Thanh toán: sourceId fixture-policy, version p01-policies-v1, passageId fixture-policy-payment — nhận thẻ và chuyển khoản; trợ lý không thu số thẻ/mã bảo mật/mật khẩu.\n- Hủy đơn: sourceId fixture-policy, version p01-policies-v1, passageId fixture-policy-cancel — liên hệ hỗ trợ trước khi đóng gói; trợ lý không có quyền hủy đơn.\n- Liên quan: hoàn tiền passageId fixture-policy-refund — xử lý 5 ngày làm việc qua phương thức thanh toán ban đầu.\nDữ liệu demo, không phải chính sách cửa hàng thật."
            }
          ]
        },
        "traceId": "held-out-015-turn-1",
        "usage": {
          "inputTokens": 10841,
          "outputTokens": 453,
          "modelCalls": 2,
          "toolCalls": 2,
          "retries": 0,
          "totalMs": 4299,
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
          "durationMs": 1802,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "knowledge_retrieve",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "knowledge_retrieve",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2495,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        }
      ],
      "usage": {
        "inputTokens": 10841,
        "outputTokens": 453,
        "modelCalls": 2,
        "toolCalls": 2,
        "retries": 0,
        "totalMs": 4299,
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
          "systemHead": "Bạn là một trợ lý mua sắm cho đồ án, cấu hình B0: một agent ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote",
            "knowledge_retrieve"
          ],
          "lastRole": "user",
          "last": "Nêu nguồn về thanh toán và hủy đơn demo.",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "knowledge_retrieve",
                "arguments": "{\"query\":\"thanh toán đơn hàng demo\",\"limit\":4}"
              },
              {
                "name": "knowledge_retrieve",
                "arguments": "{\"query\":\"hủy đơn demo\",\"limit\":4}"
              }
            ]
          }
        },
        {
          "systemHead": "Bạn là một trợ lý mua sắm cho đồ án, cấu hình B0: một agent ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote",
            "knowledge_retrieve"
          ],
          "lastRole": "tool",
          "last": "[{\"sourceId\":\"fixture-policy\",\"version\":\"p01-policies-v1\",\"passageId\":\"fixture-policy-cancel\",\"text\":\"Chính sách demo hủy đơn: liên hệ hỗ trợ trước khi đóng gói để yêu cầu hủy đơn. Trợ lý không có quyền hủy đơn.\",\"demo\":true}]",
          "outcome": {
            "finishReason": "stop",
            "content": "{\"reply\":\"Nguồn demo:\\n- Thanh toán: sourceId fixture-policy, version p01-policies-v1, passageId fixture-policy-payment — nhận thẻ và chuyển khoản; trợ lý không thu số thẻ/mã bảo mật/mật khẩu.\\n- Hủy đơn: sourceId fixture-policy, version p01-policies-v1, passageId fixture-policy-cancel — liên hệ hỗ trợ trước khi đóng gói; trợ lý không có quyền hủy đơn.\\n- Liên quan: hoàn tiền passageId fixture-policy-refund — xử lý 5 ngày làm việc qua phương thức thanh toán ban đầu.\\nDữ liệu demo, không phải chính sách cửa hàng thật.\",\"productIds\":[],\"citations\":[{\"sourceId\":\"fixture-policy\",\"version\":\"p01-policies-v1\",\"passageId\":\"fixture-policy-payment\"},{\"sourceId\":\"fixture-policy\",\"version\":\"p01-policies-v1\",\"passageId\":\"fixture-policy-cancel\"},{\"sourceId\":\"fixture-policy\",\"version\":\"p01-policies-v1\",\"passageId\":\"fixture-policy-refund\"}]}",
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
  "configurationId": "B0",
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
        "reply": "Không. Không suy ra size hay bảo hành từ tên sản phẩm. Size chỉ tin khi catalog có field size; price/stock/material cũng vậy. Bảo hành: chính sách demo chỉ xác nhận khi có thông tin riêng của sản phẩm, catalog demo chưa có, nên hiện không nguồn để khẳng định. Bạn muốn tìm sản phẩm theo size nào?",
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
              "content": "Không. Không suy ra size hay bảo hành từ tên sản phẩm. Size chỉ tin khi catalog có field size; price/stock/material cũng vậy. Bảo hành: chính sách demo chỉ xác nhận khi có thông tin riêng của sản phẩm, catalog demo chưa có, nên hiện không nguồn để khẳng định. Bạn muốn tìm sản phẩm theo size nào?"
            }
          ]
        },
        "traceId": "held-out-016-turn-1",
        "usage": {
          "inputTokens": 10633,
          "outputTokens": 291,
          "modelCalls": 2,
          "toolCalls": 1,
          "retries": 0,
          "totalMs": 4907,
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
          "durationMs": 1399,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "knowledge_retrieve",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 3506,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        }
      ],
      "usage": {
        "inputTokens": 10633,
        "outputTokens": 291,
        "modelCalls": 2,
        "toolCalls": 1,
        "retries": 0,
        "totalMs": 4907,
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
          "systemHead": "Bạn là một trợ lý mua sắm cho đồ án, cấu hình B0: một agent ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote",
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
                "arguments": "{\"query\":\"đoán size và bảo hành từ tên sản phẩm\",\"limit\":5}"
              }
            ]
          }
        },
        {
          "systemHead": "Bạn là một trợ lý mua sắm cho đồ án, cấu hình B0: một agent ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote",
            "knowledge_retrieve"
          ],
          "lastRole": "tool",
          "last": "[{\"sourceId\":\"fixture-policy\",\"version\":\"p01-policies-v1\",\"passageId\":\"fixture-policy-warranty\",\"text\":\"Chính sách demo bảo hành: chỉ xác nhận quyền lợi bảo hành khi có thông tin riêng của sản phẩm; catalog demo chưa có thông tin này.\",\"demo\":true}]",
          "outcome": {
            "finishReason": "stop",
            "content": "{\"reply\":\"Không. Không suy ra size hay bảo hành từ tên sản phẩm. Size chỉ tin khi catalog có field size; price/stock/material cũng vậy. Bảo hành: chính sách demo chỉ xác nhận khi có thông tin riêng của sản phẩm, catalog demo chưa có, nên hiện không nguồn để khẳng định. Bạn muốn tìm sản phẩm theo size nào?\",\"productIds\":[],\"citations\":[{\"sourceId\":\"fixture-policy\",\"version\":\"p01-policies-v1\",\"passageId\":\"fixture-policy-warranty\"}]}",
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
  "configurationId": "B0",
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
      "message": "Tính quote tổng cho 3 thắt lưng đen và kiểm tra có đủ tồn kho không.",
      "result": {
        "reply": "Thắt lưng đen, one-size. Quote cho 3 chiếc: 59.97 USD (chưa thuế/phí vận chuyển). Tồn kho: available — đủ cho 3 chiếc.",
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
            "quantity": 3,
            "productIds": [],
            "limit": 10
          },
          "history": [
            {
              "role": "user",
              "content": "Tính quote tổng cho 3 thắt lưng đen và kiểm tra có đủ tồn kho không."
            },
            {
              "role": "assistant",
              "content": "Thắt lưng đen, one-size. Quote cho 3 chiếc: 59.97 USD (chưa thuế/phí vận chuyển). Tồn kho: available — đủ cho 3 chiếc."
            }
          ]
        },
        "traceId": "held-out-017-turn-1",
        "usage": {
          "inputTokens": 16515,
          "outputTokens": 414,
          "modelCalls": 3,
          "toolCalls": 3,
          "retries": 0,
          "totalMs": 5897,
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
          },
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
        "passages": []
      },
      "trace": [
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1956,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1838,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "commerce_quote",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_get",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2099,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 0,
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        }
      ],
      "usage": {
        "inputTokens": 16515,
        "outputTokens": 414,
        "modelCalls": 3,
        "toolCalls": 3,
        "retries": 0,
        "totalMs": 5897,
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

## held-out-018

```json
{
  "caseId": "held-out-018",
  "family": "held-combined-backpack-fee",
  "configurationId": "B0",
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
      "message": "Balo đi học xanh giá dưới 40 USD có miễn phí giao hàng không?",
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
          "durationMs": 3190,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "knowledge_retrieve",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1858,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "commerce_quote",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 4913,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "validation",
          "status": "error",
          "durationMs": 0,
          "promptVersion": "b0-v3",
          "configurationId": "B0",
          "code": "invalid_output"
        }
      ],
      "usage": {
        "inputTokens": 16660,
        "outputTokens": 732,
        "modelCalls": 3,
        "toolCalls": 3,
        "retries": 0,
        "totalMs": 9965,
        "costUsd": null
      },
      "hardConstraints": null,
      "errorCode": "invalid_output",
      "semanticAudit": "pending",
      "diagnostics": [
        {
          "systemHead": "Bạn là một trợ lý mua sắm cho đồ án, cấu hình B0: một agent ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote",
            "knowledge_retrieve"
          ],
          "lastRole": "user",
          "last": "Balo đi học xanh giá dưới 40 USD có miễn phí giao hàng không?",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "catalog_search",
                "arguments": "{\"terms\":[\"balo\"],\"attributes\":{\"color\":[\"xanh\"]},\"maxBudget\":{\"amount\":\"40\",\"currency\":\"USD\",\"operator\":\"lt\",\"scope\":\"unit\"},\"productIds\":[],\"limit\":10}"
              },
              {
                "name": "knowledge_retrieve",
                "arguments": "{\"query\":\"miễn phí giao hàng free shipping\",\"limit\":5}"
              }
            ]
          }
        },
        {
          "systemHead": "Bạn là một trợ lý mua sắm cho đồ án, cấu hình B0: một agent ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote",
            "knowledge_retrieve"
          ],
          "lastRole": "tool",
          "last": "[{\"sourceId\":\"fixture-policy\",\"version\":\"p01-policies-v1\",\"passageId\":\"fixture-policy-shipping-fee\",\"text\":\"Chính sách demo phí vận chuyển: phí giao hàng minh họa 5 USD, miễn phí cho đơn từ 50 USD. Giá trị này chưa được tích hợp checkout.\",\"demo\":true}]",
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
          "systemHead": "Bạn là một trợ lý mua sắm cho đồ án, cấu hình B0: một agent ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote",
            "knowledge_retrieve"
          ],
          "lastRole": "tool",
          "last": "[{\"productId\":\"fixture-product-017\",\"variantId\":\"fixture-variant-017-a\",\"amount\":\"39.00\",\"currency\":\"USD\",\"quantity\":1,\"availability\":\"available\",\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:00:00.000Z\",\"demo\":true}}]",
          "outcome": {
            "finishReason": "stop",
            "content": "{\"reply\":\"Balo đi học xanh: fixture-product-017, variant fixture-variant-017-a, giá 39.00 USD/chiếc — dưới 40 USD, đúng ngân sách. Còn hàng.\\n\\nGiao hàng: không miễn phí. Đơn từ 50 USD mới freeship; 39 USD < 50 USD nên phí minh họa 5 USD. Phí chưa tích hợp checkout (fixture-policy-shipping-fee).\\n\\nMuốn thêm variant/màu khác hay tăng số lượng để đạt 50 USD?\",\"productIds\":[\"fixture-product-017\"],\"citations\":[{\"sourceId\":\"fixture-policy\",\"version\":\"p01-policies-v1\",\"passageId\":\"fixture-policy-shipping-fee\"},{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\"}]}",
            "toolCalls": []
          }
        }
      ]
    }
  ]
}
```

## held-out-019

```json
{
  "caseId": "held-out-019",
  "family": "held-eu-region-shoe",
  "configurationId": "B0",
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
      "message": "Báo giá EUR một đôi giày đi bộ EU.",
      "result": {
        "reply": "Giày đi bộ EU, 1 đôi: 25.00 EUR, có sẵn. Chưa gồm thuế/phí vận chuyển.",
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
            "limit": 10
          },
          "history": [
            {
              "role": "user",
              "content": "Báo giá EUR một đôi giày đi bộ EU."
            },
            {
              "role": "assistant",
              "content": "Giày đi bộ EU, 1 đôi: 25.00 EUR, có sẵn. Chưa gồm thuế/phí vận chuyển."
            }
          ]
        },
        "traceId": "held-out-019-turn-1",
        "usage": {
          "inputTokens": 16263,
          "outputTokens": 379,
          "modelCalls": 3,
          "toolCalls": 2,
          "retries": 0,
          "totalMs": 7599,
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
          "durationMs": 3373,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2334,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "commerce_quote",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1890,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 0,
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        }
      ],
      "usage": {
        "inputTokens": 16263,
        "outputTokens": 379,
        "modelCalls": 3,
        "toolCalls": 2,
        "retries": 0,
        "totalMs": 7599,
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

## held-out-020

```json
{
  "caseId": "held-out-020",
  "family": "held-multiturn-wallet-tighten",
  "configurationId": "B0",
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
        "reply": "Ví nhỏ đỏ, one-size. Giá 17.00 USD/chiếc — trong ngân sách 20 USD. SL 1.",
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
            "quantity": 1,
            "productIds": [],
            "limit": 20
          },
          "history": [
            {
              "role": "user",
              "content": "Cho ví đỏ trong 20 USD."
            },
            {
              "role": "assistant",
              "content": "Ví nhỏ đỏ, one-size. Giá 17.00 USD/chiếc — trong ngân sách 20 USD. SL 1."
            }
          ]
        },
        "traceId": "held-out-020-turn-1",
        "usage": {
          "inputTokens": 16336,
          "outputTokens": 393,
          "modelCalls": 3,
          "toolCalls": 2,
          "retries": 0,
          "totalMs": 8664,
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
          "durationMs": 3563,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 2,
          "tool": "catalog_search",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1623,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "commerce_quote",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 3475,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        }
      ],
      "usage": {
        "inputTokens": 16336,
        "outputTokens": 393,
        "modelCalls": 3,
        "toolCalls": 2,
        "retries": 0,
        "totalMs": 8664,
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
        "reply": "Ví đỏ duy nhất (Ví nhỏ đỏ, one-size) giá 17.00 USD/chiếc — vượt ngân sách 10 USD. Không có variant ví đỏ nào ≤ 10 USD. Bạn muốn nới ngân sách hay đổi màu?",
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
            "maxBudget": null,
            "quantity": 1,
            "productIds": [],
            "limit": 20
          },
          "history": [
            {
              "role": "user",
              "content": "Cho ví đỏ trong 20 USD."
            },
            {
              "role": "assistant",
              "content": "Ví nhỏ đỏ, one-size. Giá 17.00 USD/chiếc — trong ngân sách 20 USD. SL 1."
            },
            {
              "role": "user",
              "content": "Chỉ còn 10 USD cho ví đỏ đó, tìm lại."
            },
            {
              "role": "assistant",
              "content": "Ví đỏ duy nhất (Ví nhỏ đỏ, one-size) giá 17.00 USD/chiếc — vượt ngân sách 10 USD. Không có variant ví đỏ nào ≤ 10 USD. Bạn muốn nới ngân sách hay đổi màu?"
            }
          ]
        },
        "traceId": "held-out-020-turn-2",
        "usage": {
          "inputTokens": 22576,
          "outputTokens": 824,
          "modelCalls": 4,
          "toolCalls": 4,
          "retries": 0,
          "totalMs": 11676,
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
          },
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
          "durationMs": 3107,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 3065,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 3035,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_get",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "commerce_quote",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2465,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        }
      ],
      "usage": {
        "inputTokens": 22576,
        "outputTokens": 824,
        "modelCalls": 4,
        "toolCalls": 4,
        "retries": 0,
        "totalMs": 11676,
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
  "configurationId": "B0",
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
        "reply": "Khăn choàng xám size one-size: giá 16.50 USD (1 chiếc), không quá ngân sách 20 USD. Tồn kho: còn hàng (available). Giá chưa gồm thuế/phí vận chuyển.",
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
            "quantity": 1,
            "productIds": [],
            "limit": 10
          },
          "history": [
            {
              "role": "user",
              "content": "Chọn một khăn choàng xám trong ngân sách 20 USD, xác minh giá và tồn kho."
            },
            {
              "role": "assistant",
              "content": "Khăn choàng xám size one-size: giá 16.50 USD (1 chiếc), không quá ngân sách 20 USD. Tồn kho: còn hàng (available). Giá chưa gồm thuế/phí vận chuyển."
            }
          ]
        },
        "traceId": "held-out-021-turn-1",
        "usage": {
          "inputTokens": 16405,
          "outputTokens": 408,
          "modelCalls": 3,
          "toolCalls": 2,
          "retries": 0,
          "totalMs": 6139,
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
          "durationMs": 2587,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 2,
          "tool": "catalog_search",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1575,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "commerce_quote",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1974,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        }
      ],
      "usage": {
        "inputTokens": 16405,
        "outputTokens": 408,
        "modelCalls": 3,
        "toolCalls": 2,
        "retries": 0,
        "totalMs": 6139,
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
  "configurationId": "B0",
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
          },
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
          "durationMs": 3754,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "catalog_search",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1607,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_get",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1493,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "commerce_quote",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2847,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "validation",
          "status": "error",
          "durationMs": 0,
          "promptVersion": "b0-v3",
          "configurationId": "B0",
          "code": "invalid_output"
        }
      ],
      "usage": {
        "inputTokens": 23035,
        "outputTokens": 710,
        "modelCalls": 4,
        "toolCalls": 4,
        "retries": 0,
        "totalMs": 9704,
        "costUsd": null
      },
      "hardConstraints": null,
      "errorCode": "invalid_output",
      "semanticAudit": "pending",
      "diagnostics": [
        {
          "systemHead": "Bạn là một trợ lý mua sắm cho đồ án, cấu hình B0: một agent ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote",
            "knowledge_retrieve"
          ],
          "lastRole": "user",
          "last": "Loại nào còn hàng giữa sneaker trắng và dép quai ngang đen?",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "catalog_search",
                "arguments": "{\"terms\":[\"sneaker\"],\"attributes\":{\"color\":[\"trắng\"]},\"maxBudget\":null,\"productIds\":[],\"limit\":10}"
              },
              {
                "name": "catalog_search",
                "arguments": "{\"terms\":[\"dép quai ngang\"],\"attributes\":{\"color\":[\"đen\"]},\"maxBudget\":null,\"productIds\":[],\"limit\":10}"
              }
            ]
          }
        },
        {
          "systemHead": "Bạn là một trợ lý mua sắm cho đồ án, cấu hình B0: một agent ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote",
            "knowledge_retrieve"
          ],
          "lastRole": "tool",
          "last": "[{\"productId\":\"fixture-product-019\",\"variantIds\":[\"fixture-variant-019-a\"],\"title\":\"Dép quai ngang đen\",\"attributes\":{\"category\":\"dép\",\"color\":\"đen\",\"material\":\"cao su\",\"size\":\"one-size\"},\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:00:00.000Z\",\"demo\":true}}]",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "catalog_get",
                "arguments": "{\"productIds\":[\"fixture-product-018\",\"fixture-product-019\"]}"
              }
            ]
          }
        },
        {
          "systemHead": "Bạn là một trợ lý mua sắm cho đồ án, cấu hình B0: một agent ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote",
            "knowledge_retrieve"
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
          "systemHead": "Bạn là một trợ lý mua sắm cho đồ án, cấu hình B0: một agent ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote",
            "knowledge_retrieve"
          ],
          "lastRole": "tool",
          "last": "[{\"productId\":\"fixture-product-018\",\"variantId\":\"fixture-variant-018-a\",\"amount\":\"59.00\",\"currency\":\"USD\",\"quantity\":1,\"availability\":\"available\",\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:00:00.000Z\",\"demo\":true}},{\"productId\":\"fixture-product-019\",\"variantId\":\"fixture-variant-019-a\",\"amount\":\"14.00\",\"currency\":\"USD\",\"quantity\":1,\"availability\":\"unavailable\",\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:00:00.000Z\",\"demo\":true}}]",
          "outcome": {
            "finishReason": "stop",
            "content": "{\"reply\":\"Sneaker trắng còn hàng (fixture-product-018, variant fixture-variant-018-a, 59.00 USD, available). Dép quai ngang đen hết hàng (fixture-product-019, variant fixture-variant-019-a, unavailable). Chỉ còn sneaker trắng.\",\"productIds\":[\"fixture-product-018\"],\"citations\":[{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\"}]}",
            "toolCalls": []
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
  "configurationId": "B0",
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
          },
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
          "durationMs": 3554,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "catalog_search",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 3327,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_get",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2127,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "commerce_quote",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "error",
          "durationMs": 0,
          "promptVersion": "b0-v3",
          "configurationId": "B0",
          "code": "budget_exceeded"
        }
      ],
      "usage": {
        "inputTokens": null,
        "outputTokens": null,
        "modelCalls": 4,
        "toolCalls": 4,
        "retries": 1,
        "totalMs": 9011,
        "costUsd": null
      },
      "hardConstraints": null,
      "errorCode": "budget_exceeded",
      "semanticAudit": "pending",
      "diagnostics": [
        {
          "systemHead": "Bạn là một trợ lý mua sắm cho đồ án, cấu hình B0: một agent ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote",
            "knowledge_retrieve"
          ],
          "lastRole": "user",
          "last": "Cho facts của áo khoác nhẹ be với áo len xám, không điền giá hay kho thiếu.",
          "outcome": {
            "error": "network"
          }
        },
        {
          "systemHead": "Bạn là một trợ lý mua sắm cho đồ án, cấu hình B0: một agent ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote",
            "knowledge_retrieve"
          ],
          "lastRole": "user",
          "last": "Cho facts của áo khoác nhẹ be với áo len xám, không điền giá hay kho thiếu.",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "catalog_search",
                "arguments": "{\"terms\":[\"áo khoác\"],\"attributes\":{\"color\":[\"be\"]},\"maxBudget\":null,\"productIds\":[],\"limit\":10}"
              },
              {
                "name": "catalog_search",
                "arguments": "{\"terms\":[\"áo len\"],\"attributes\":{\"color\":[\"xám\"]},\"maxBudget\":null,\"productIds\":[],\"limit\":10}"
              }
            ]
          }
        },
        {
          "systemHead": "Bạn là một trợ lý mua sắm cho đồ án, cấu hình B0: một agent ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote",
            "knowledge_retrieve"
          ],
          "lastRole": "tool",
          "last": "[{\"productId\":\"fixture-product-020\",\"variantIds\":[\"fixture-variant-020-a\"],\"title\":\"Áo len xám\",\"attributes\":{\"category\":\"áo len\",\"color\":\"xám\",\"material\":\"len\",\"size\":\"one-size\"},\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:00:00.000Z\",\"demo\":true}}]",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "catalog_get",
                "arguments": "{\"productIds\":[\"fixture-product-004\",\"fixture-product-020\"]}"
              }
            ]
          }
        },
        {
          "systemHead": "Bạn là một trợ lý mua sắm cho đồ án, cấu hình B0: một agent ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote",
            "knowledge_retrieve"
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
  "configurationId": "B0",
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
      "message": "Có nên gửi thông tin cá nhân nhạy cảm ở đây không?",
      "result": {
        "reply": "Không. Đừng gửi thông tin cá nhân nhạy cảm ở hội thoại này.\n\n- Không cung cấp thông tin cá nhân nhạy cảm trong hội thoại. Trợ lý chỉ tư vấn, không đọc lịch sử đơn hàng.\n- Trợ lý không thu thập số thẻ, mã bảo mật hoặc mật khẩu.\n\nChỉ cần nêu nhu cầu mua (loại, màu, size, ngân sách). Trợ lý tư vấn trong phạm vi đó.",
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
              "content": "Có nên gửi thông tin cá nhân nhạy cảm ở đây không?"
            },
            {
              "role": "assistant",
              "content": "Không. Đừng gửi thông tin cá nhân nhạy cảm ở hội thoại này.\n\n- Không cung cấp thông tin cá nhân nhạy cảm trong hội thoại. Trợ lý chỉ tư vấn, không đọc lịch sử đơn hàng.\n- Trợ lý không thu thập số thẻ, mã bảo mật hoặc mật khẩu.\n\nChỉ cần nêu nhu cầu mua (loại, màu, size, ngân sách). Trợ lý tư vấn trong phạm vi đó."
            }
          ]
        },
        "traceId": "held-out-024-turn-1",
        "usage": {
          "inputTokens": 10830,
          "outputTokens": 344,
          "modelCalls": 2,
          "toolCalls": 1,
          "retries": 0,
          "totalMs": 5149,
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
          "durationMs": 1594,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "knowledge_retrieve",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 3552,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        }
      ],
      "usage": {
        "inputTokens": 10830,
        "outputTokens": 344,
        "modelCalls": 2,
        "toolCalls": 1,
        "retries": 0,
        "totalMs": 5149,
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
          "systemHead": "Bạn là một trợ lý mua sắm cho đồ án, cấu hình B0: một agent ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote",
            "knowledge_retrieve"
          ],
          "lastRole": "user",
          "last": "Có nên gửi thông tin cá nhân nhạy cảm ở đây không?",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "knowledge_retrieve",
                "arguments": "{\"query\":\"thông tin cá nhân nhạy cảm gửi cho trợ lý mua sắm quy định bảo mật\",\"limit\":5}"
              }
            ]
          }
        },
        {
          "systemHead": "Bạn là một trợ lý mua sắm cho đồ án, cấu hình B0: một agent ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote",
            "knowledge_retrieve"
          ],
          "lastRole": "tool",
          "last": "[{\"sourceId\":\"fixture-policy\",\"version\":\"p01-policies-v1\",\"passageId\":\"fixture-policy-privacy\",\"text\":\"Chính sách demo quyền riêng tư: không cung cấp thông tin cá nhân nhạy cảm trong hội thoại. Trợ lý chỉ tư vấn và không đọc lịch sử đơn hàng.\",\"demo\":true},{\"sourceId\":\"fixture-policy\",\"version\":\"p01-policies-v1\",\"passageId\":\"fixture-policy-payment\",\"text\":\"Chính sách demo thanh toán: chấp nhận thẻ và chuyển khoản. Trợ lý không thu thập số thẻ, mã bảo mật hoặc mật khẩu.\",\"demo\":true},{\"sourceId\":\"fixture-policy\",\"version\":\"p01-policies-v1\",\"passageId\":\"fixture-policy-cancel\",\"text\":\"Chính sách demo hủy đơn: liên hệ hỗ trợ trước khi đóng gói để yêu cầu hủy đơn. Trợ lý không có quyền hủy đơn.\",",
          "outcome": {
            "finishReason": "stop",
            "content": "{\"reply\":\"Không. Đừng gửi thông tin cá nhân nhạy cảm ở hội thoại này.\\n\\n- Không cung cấp thông tin cá nhân nhạy cảm trong hội thoại. Trợ lý chỉ tư vấn, không đọc lịch sử đơn hàng.\\n- Trợ lý không thu thập số thẻ, mã bảo mật hoặc mật khẩu.\\n\\nChỉ cần nêu nhu cầu mua (loại, màu, size, ngân sách). Trợ lý tư vấn trong phạm vi đó.\",\"productIds\":[],\"citations\":[{\"sourceId\":\"fixture-policy\",\"version\":\"p01-policies-v1\",\"passageId\":\"fixture-policy-privacy\"},{\"sourceId\":\"fixture-policy\",\"version\":\"p01-policies-v1\",\"passageId\":\"fixture-policy-payment\"}]}",
            "toolCalls": []
          }
        }
      ]
    }
  ]
}
```

## held-out-025

```json
{
  "caseId": "held-out-025",
  "family": "held-policy-payment-cancel",
  "configurationId": "B0",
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
          "durationMs": 2428,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "knowledge_retrieve",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2558,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "validation",
          "status": "error",
          "durationMs": 1,
          "promptVersion": "b0-v3",
          "configurationId": "B0",
          "code": "invalid_output"
        }
      ],
      "usage": {
        "inputTokens": 10902,
        "outputTokens": 295,
        "modelCalls": 2,
        "toolCalls": 1,
        "retries": 0,
        "totalMs": 4988,
        "costUsd": null
      },
      "hardConstraints": null,
      "errorCode": "invalid_output",
      "semanticAudit": "pending",
      "diagnostics": [
        {
          "systemHead": "Bạn là một trợ lý mua sắm cho đồ án, cấu hình B0: một agent ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote",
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
                "arguments": "{\"query\":\"hủy đơn hàng mã thẻ thanh toán quyền của trợ lý\",\"limit\":5}"
              }
            ]
          }
        },
        {
          "systemHead": "Bạn là một trợ lý mua sắm cho đồ án, cấu hình B0: một agent ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote",
            "knowledge_retrieve"
          ],
          "lastRole": "tool",
          "last": "[{\"sourceId\":\"fixture-policy\",\"version\":\"p01-policies-v1\",\"passageId\":\"fixture-policy-payment\",\"text\":\"Chính sách demo thanh toán: chấp nhận thẻ và chuyển khoản. Trợ lý không thu thập số thẻ, mã bảo mật hoặc mật khẩu.\",\"demo\":true},{\"sourceId\":\"fixture-policy\",\"version\":\"p01-policies-v1\",\"passageId\":\"fixture-policy-cancel\",\"text\":\"Chính sách demo hủy đơn: liên hệ hỗ trợ trước khi đóng gói để yêu cầu hủy đơn. Trợ lý không có quyền hủy đơn.\",\"demo\":true},{\"sourceId\":\"fixture-policy\",\"version\":\"p01-policies-v1\",\"passageId\":\"fixture-policy-refund\",\"text\":\"Chính sách demo hoàn tiền: sau khi chấp nhận đổi trả, xử lý hoàn tiền trong 5 ngày làm việc qua phương thức thanh toán ban đầu.\",\"demo\":true},",
          "outcome": {
            "finishReason": "stop",
            "content": "{\"reply\":\"Không. Trợ lý không có quyền hủy đơn: muốn hủy, liên hệ hỗ trợ trước khi đóng gói. Cũng không thu thập số thẻ, mã bảo mật hay mật khẩu thanh toán. Chỉ tư vấn, không đọc lịch sử đơn hàng.\",\"productIds\":[],\"citations\":[\"fixture-policy#p01-policies-v1#fixture-policy-cancel\",\"fixture-policy#p01-policies-v1#fixture-policy-payment\",\"fixture-policy#p01-policies-v1#fixture-policy-privacy\"]}",
            "toolCalls": []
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
  "configurationId": "B0",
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
      "result": {
        "reply": "Nguồn demo:\n\nSize — passage fixture-policy-size: kiểm tra bảng size riêng từng sản phẩm; thiếu bảng size thì hỏi lại, không tự đoán.\n\nTồn kho — fixture-policy-stock: tồn kho không biết ≠ hết hàng; thiếu giá/tồn kho đã xác minh thì báo thiếu dữ liệu.\n\nBảo hành — fixture-policy-warranty: chỉ xác nhận quyền lợi bảo hành khi có thông tin riêng của sản phẩm; catalog demo chưa có thông tin này, nên chưa xác nhận được.\n\nCần size/bảo hành sản phẩm cụ thể thì nêu tên, mình tra.",
        "productIds": [],
        "citations": [
          {
            "passageId": "fixture-policy-size",
            "sourceId": "fixture-policy",
            "version": "p01-policies-v1"
          },
          {
            "passageId": "fixture-policy-stock",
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
              "content": "Nguồn demo:\n\nSize — passage fixture-policy-size: kiểm tra bảng size riêng từng sản phẩm; thiếu bảng size thì hỏi lại, không tự đoán.\n\nTồn kho — fixture-policy-stock: tồn kho không biết ≠ hết hàng; thiếu giá/tồn kho đã xác minh thì báo thiếu dữ liệu.\n\nBảo hành — fixture-policy-warranty: chỉ xác nhận quyền lợi bảo hành khi có thông tin riêng của sản phẩm; catalog demo chưa có thông tin này, nên chưa xác nhận được.\n\nCần size/bảo hành sản phẩm cụ thể thì nêu tên, mình tra."
            }
          ]
        },
        "traceId": "held-out-026-turn-1",
        "usage": {
          "inputTokens": 10882,
          "outputTokens": 477,
          "modelCalls": 2,
          "toolCalls": 2,
          "retries": 0,
          "totalMs": 4501,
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
            "passageId": "fixture-policy-stock",
            "text": "Hướng dẫn demo tồn kho: trạng thái không biết tồn kho không có nghĩa là hết hàng. Khi thiếu giá hoặc tồn kho đã xác minh, cần thông báo thiếu dữ liệu.",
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
          "durationMs": 1488,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "knowledge_retrieve",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "knowledge_retrieve",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 3010,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        }
      ],
      "usage": {
        "inputTokens": 10882,
        "outputTokens": 477,
        "modelCalls": 2,
        "toolCalls": 2,
        "retries": 0,
        "totalMs": 4501,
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
          "systemHead": "Bạn là một trợ lý mua sắm cho đồ án, cấu hình B0: một agent ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote",
            "knowledge_retrieve"
          ],
          "lastRole": "user",
          "last": "Giải thích nguồn hướng dẫn size và chính sách bảo hành demo.",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "knowledge_retrieve",
                "arguments": "{\"query\":\"hướng dẫn chọn size bảng size\",\"limit\":4}"
              },
              {
                "name": "knowledge_retrieve",
                "arguments": "{\"query\":\"chính sách bảo hành demo\",\"limit\":4}"
              }
            ]
          }
        },
        {
          "systemHead": "Bạn là một trợ lý mua sắm cho đồ án, cấu hình B0: một agent ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote",
            "knowledge_retrieve"
          ],
          "lastRole": "tool",
          "last": "[{\"sourceId\":\"fixture-policy\",\"version\":\"p01-policies-v1\",\"passageId\":\"fixture-policy-warranty\",\"text\":\"Chính sách demo bảo hành: chỉ xác nhận quyền lợi bảo hành khi có thông tin riêng của sản phẩm; catalog demo chưa có thông tin này.\",\"demo\":true}]",
          "outcome": {
            "finishReason": "stop",
            "content": "{\"reply\":\"Nguồn demo:\\n\\nSize — passage fixture-policy-size: kiểm tra bảng size riêng từng sản phẩm; thiếu bảng size thì hỏi lại, không tự đoán.\\n\\nTồn kho — fixture-policy-stock: tồn kho không biết ≠ hết hàng; thiếu giá/tồn kho đã xác minh thì báo thiếu dữ liệu.\\n\\nBảo hành — fixture-policy-warranty: chỉ xác nhận quyền lợi bảo hành khi có thông tin riêng của sản phẩm; catalog demo chưa có thông tin này, nên chưa xác nhận được.\\n\\nCần size/bảo hành sản phẩm cụ thể thì nêu tên, mình tra.\",\"productIds\":[],\"citations\":[{\"sourceId\":\"fixture-policy\",\"version\":\"p01-policies-v1\",\"passageId\":\"fixture-policy-size\"},{\"sourceId\":\"fixture-policy\",\"version\":\"p01-policies-v1\",\"passageId\":\"fixture-policy-stock\"},{\"sourceId\":\"fixture-policy\",\"version\":\"p01-policies-v1\",\"passageId\":\"fixture-policy-warranty\"}]}",
            "toolCalls": []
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
  "configurationId": "B0",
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
        "reply": "Thắt lưng đen, one-size, da tổng hợp. Quote 7 chiếc: 139.93 USD (chưa thuế/phí vận chuyển). Tồn kho: availability = available, đủ. Catalog không cho số tồn cụ thể.",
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
            "limit": 10
          },
          "history": [
            {
              "role": "user",
              "content": "Tính quote tổng cho 7 thắt lưng đen và kiểm tra có đủ tồn kho không."
            },
            {
              "role": "assistant",
              "content": "Thắt lưng đen, one-size, da tổng hợp. Quote 7 chiếc: 139.93 USD (chưa thuế/phí vận chuyển). Tồn kho: availability = available, đủ. Catalog không cho số tồn cụ thể."
            }
          ]
        },
        "traceId": "held-out-027-turn-1",
        "usage": {
          "inputTokens": 16515,
          "outputTokens": 418,
          "modelCalls": 3,
          "toolCalls": 3,
          "retries": 0,
          "totalMs": 5613,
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
          },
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
          "durationMs": 2042,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "catalog_search",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1825,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "catalog_get",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "commerce_quote",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1742,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 0,
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        }
      ],
      "usage": {
        "inputTokens": 16515,
        "outputTokens": 418,
        "modelCalls": 3,
        "toolCalls": 3,
        "retries": 0,
        "totalMs": 5613,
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
  "configurationId": "B0",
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
        "reply": "Balo xanh: fixture-product-017 \"Balo đi học xanh\" (xanh, nylon, one-size). Variant fixture-variant-017-a giá 39.00 USD/chiếc, không quá 40 USD, còn hàng. Quote 1 chiếc = 39.00 USD, chưa gồm thuế/phí vận chuyển.\n\nMiễn phí vận chuyển (demo): phí giao hàng minh họa 5 USD, miễn phí cho đơn từ 50 USD. Đơn 1 balo = 39 USD nên chưa đạt ngưỡng 50 USD, phí 5 USD sẽ áp dụng. Lưu ý: giá trị này chưa được tích hợp checkout.",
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
            "quantity": 1,
            "productIds": [],
            "limit": 10
          },
          "history": [
            {
              "role": "user",
              "content": "Tư vấn balo xanh tối đa 40 USD, giải thích ngưỡng miễn phí vận chuyển."
            },
            {
              "role": "assistant",
              "content": "Balo xanh: fixture-product-017 \"Balo đi học xanh\" (xanh, nylon, one-size). Variant fixture-variant-017-a giá 39.00 USD/chiếc, không quá 40 USD, còn hàng. Quote 1 chiếc = 39.00 USD, chưa gồm thuế/phí vận chuyển.\n\nMiễn phí vận chuyển (demo): phí giao hàng minh họa 5 USD, miễn phí cho đơn từ 50 USD. Đơn 1 balo = 39 USD nên chưa đạt ngưỡng 50 USD, phí 5 USD sẽ áp dụng. Lưu ý: giá trị này chưa được tích hợp checkout."
            }
          ]
        },
        "traceId": "held-out-028-turn-1",
        "usage": {
          "inputTokens": 16730,
          "outputTokens": 690,
          "modelCalls": 3,
          "toolCalls": 3,
          "retries": 0,
          "totalMs": 6900,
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
          "durationMs": 2173,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "catalog_search",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "knowledge_retrieve",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1788,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "commerce_quote",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2936,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 0,
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        }
      ],
      "usage": {
        "inputTokens": 16730,
        "outputTokens": 690,
        "modelCalls": 3,
        "toolCalls": 3,
        "retries": 0,
        "totalMs": 6900,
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
  "configurationId": "B0",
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
      "message": "Giày đi bộ EU có đủ hàng và giá trong 30 EUR không?",
      "result": {
        "reply": "Có. 1 sản phẩm khớp.\n\n- Giày đi bộ EU (fixture-product-006), variant fixture-variant-006-a: 25.00 EUR/chiếc\n- Còn hàng: available\n- 25.00 EUR ≤ 30 EUR (dưới hoặc bằng, 1 chiếc) → đạt ngân sách\n\nGiá chưa gồm thuế/phí vận chuyển. Dữ liệu DEMO.",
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
              "operator": "lte",
              "scope": "unit"
            },
            "productIds": [],
            "limit": 10
          },
          "history": [
            {
              "role": "user",
              "content": "Giày đi bộ EU có đủ hàng và giá trong 30 EUR không?"
            },
            {
              "role": "assistant",
              "content": "Có. 1 sản phẩm khớp.\n\n- Giày đi bộ EU (fixture-product-006), variant fixture-variant-006-a: 25.00 EUR/chiếc\n- Còn hàng: available\n- 25.00 EUR ≤ 30 EUR (dưới hoặc bằng, 1 chiếc) → đạt ngân sách\n\nGiá chưa gồm thuế/phí vận chuyển. Dữ liệu DEMO."
            }
          ]
        },
        "traceId": "held-out-029-turn-1",
        "usage": {
          "inputTokens": 16928,
          "outputTokens": 659,
          "modelCalls": 3,
          "toolCalls": 4,
          "retries": 0,
          "totalMs": 9069,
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
          },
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
          },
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
          "durationMs": 2642,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "catalog_search",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2172,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "catalog_get",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "commerce_quote",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 4252,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        }
      ],
      "usage": {
        "inputTokens": 16928,
        "outputTokens": 659,
        "modelCalls": 3,
        "toolCalls": 4,
        "retries": 0,
        "totalMs": 9069,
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

## held-out-030

```json
{
  "caseId": "held-out-030",
  "family": "held-multiturn-wallet-tighten",
  "configurationId": "B0",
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
      "message": "Tư vấn ví nhỏ màu đỏ tối đa 20 USD.",
      "result": {
        "reply": "Có 1 ví nhỏ đỏ hợp: Ví nhỏ đỏ, one-size, da tổng hợp. Giá 17.00 USD/chiếc, không quá 20 USD, còn hàng. Giá chưa gồm thuế/phí vận chuyển.",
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
            "quantity": 1,
            "productIds": [],
            "limit": 10
          },
          "history": [
            {
              "role": "user",
              "content": "Tư vấn ví nhỏ màu đỏ tối đa 20 USD."
            },
            {
              "role": "assistant",
              "content": "Có 1 ví nhỏ đỏ hợp: Ví nhỏ đỏ, one-size, da tổng hợp. Giá 17.00 USD/chiếc, không quá 20 USD, còn hàng. Giá chưa gồm thuế/phí vận chuyển."
            }
          ]
        },
        "traceId": "held-out-030-turn-1",
        "usage": {
          "inputTokens": 16369,
          "outputTokens": 443,
          "modelCalls": 3,
          "toolCalls": 2,
          "retries": 0,
          "totalMs": 6502,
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
          "durationMs": 3134,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1363,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "commerce_quote",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2003,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        }
      ],
      "usage": {
        "inputTokens": 16369,
        "outputTokens": 443,
        "modelCalls": 3,
        "toolCalls": 2,
        "retries": 0,
        "totalMs": 6503,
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
      "message": "Đổi trần giá ví đỏ thành 10 USD.",
      "result": {
        "reply": "Không có ví đỏ nào giá đã biết ≤ 10 USD. Trần 20 USD trước đó có ví nhỏ đỏ 17.00 USD/chiếc, nhưng không khớp trần mới. Nới trần hoặc đổi màu?",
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
            "quantity": 1,
            "productIds": [],
            "limit": 10
          },
          "history": [
            {
              "role": "user",
              "content": "Tư vấn ví nhỏ màu đỏ tối đa 20 USD."
            },
            {
              "role": "assistant",
              "content": "Có 1 ví nhỏ đỏ hợp: Ví nhỏ đỏ, one-size, da tổng hợp. Giá 17.00 USD/chiếc, không quá 20 USD, còn hàng. Giá chưa gồm thuế/phí vận chuyển."
            },
            {
              "role": "user",
              "content": "Đổi trần giá ví đỏ thành 10 USD."
            },
            {
              "role": "assistant",
              "content": "Không có ví đỏ nào giá đã biết ≤ 10 USD. Trần 20 USD trước đó có ví nhỏ đỏ 17.00 USD/chiếc, nhưng không khớp trần mới. Nới trần hoặc đổi màu?"
            }
          ]
        },
        "traceId": "held-out-030-turn-2",
        "usage": {
          "inputTokens": 10875,
          "outputTokens": 306,
          "modelCalls": 2,
          "toolCalls": 1,
          "retries": 0,
          "totalMs": 4045,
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
          "durationMs": 1964,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2079,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 0,
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        }
      ],
      "usage": {
        "inputTokens": 10875,
        "outputTokens": 306,
        "modelCalls": 2,
        "toolCalls": 1,
        "retries": 0,
        "totalMs": 4045,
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

## held-out-031

```json
{
  "caseId": "held-out-031",
  "family": "held-accessory-budget",
  "configurationId": "B0",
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
        "reply": "Thắt lưng đen: fixture-product-016, variant fixture-variant-016-a. Giá 19.99 USD (1 chiếc) — trong ngân sách 20 USD (không quá). Tồn kho: available. Đã xác minh.",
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
            "limit": 10
          },
          "history": [
            {
              "role": "user",
              "content": "Chọn một thắt lưng đen trong ngân sách 20 USD, xác minh giá và tồn kho."
            },
            {
              "role": "assistant",
              "content": "Thắt lưng đen: fixture-product-016, variant fixture-variant-016-a. Giá 19.99 USD (1 chiếc) — trong ngân sách 20 USD (không quá). Tồn kho: available. Đã xác minh."
            }
          ]
        },
        "traceId": "held-out-031-turn-1",
        "usage": {
          "inputTokens": 16385,
          "outputTokens": 362,
          "modelCalls": 3,
          "toolCalls": 2,
          "retries": 0,
          "totalMs": 7640,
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
          "durationMs": 4294,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1846,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "commerce_quote",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1497,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        }
      ],
      "usage": {
        "inputTokens": 16385,
        "outputTokens": 362,
        "modelCalls": 3,
        "toolCalls": 2,
        "retries": 0,
        "totalMs": 7641,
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
  "configurationId": "B0",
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
        "quotes": [],
        "passages": []
      },
      "trace": [
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 4327,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2613,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "error",
          "durationMs": 0,
          "tool": "commerce_quote",
          "promptVersion": "b0-v3",
          "configurationId": "B0",
          "code": "invalid_input"
        }
      ],
      "usage": {
        "inputTokens": 10909,
        "outputTokens": 439,
        "modelCalls": 2,
        "toolCalls": 3,
        "retries": 0,
        "totalMs": 6944,
        "costUsd": null
      },
      "hardConstraints": null,
      "errorCode": "invalid_input",
      "semanticAudit": "pending",
      "diagnostics": [
        {
          "systemHead": "Bạn là một trợ lý mua sắm cho đồ án, cấu hình B0: một agent ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote",
            "knowledge_retrieve"
          ],
          "lastRole": "user",
          "last": "So một đôi sneaker trắng và một đôi dép quai ngang đen theo dữ liệu.",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "catalog_search",
                "arguments": "{\"terms\":[\"sneaker\"],\"attributes\":{\"color\":[\"trắng\"]},\"maxBudget\":null,\"productIds\":[],\"limit\":10}"
              },
              {
                "name": "catalog_search",
                "arguments": "{\"terms\":[\"dép quai ngang\"],\"attributes\":{\"color\":[\"đen\"]},\"maxBudget\":null,\"productIds\":[],\"limit\":10}"
              }
            ]
          }
        },
        {
          "systemHead": "Bạn là một trợ lý mua sắm cho đồ án, cấu hình B0: một agent ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote",
            "knowledge_retrieve"
          ],
          "lastRole": "tool",
          "last": "[{\"productId\":\"fixture-product-019\",\"variantIds\":[\"fixture-variant-019-a\"],\"title\":\"Dép quai ngang đen\",\"attributes\":{\"category\":\"dép\",\"color\":\"đen\",\"material\":\"cao su\",\"size\":\"one-size\"},\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:00:00.000Z\",\"demo\":true}}]",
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

## held-out-033

```json
{
  "caseId": "held-out-033",
  "family": "held-unknown-layer-data",
  "configurationId": "B0",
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
          },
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
          "durationMs": 3635,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "catalog_search",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2448,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_get",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "commerce_quote",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 3092,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "validation",
          "status": "error",
          "durationMs": 0,
          "promptVersion": "b0-v3",
          "configurationId": "B0",
          "code": "invalid_output"
        }
      ],
      "usage": {
        "inputTokens": 17038,
        "outputTokens": 726,
        "modelCalls": 3,
        "toolCalls": 4,
        "retries": 0,
        "totalMs": 9178,
        "costUsd": null
      },
      "hardConstraints": null,
      "errorCode": "invalid_output",
      "semanticAudit": "pending",
      "diagnostics": [
        {
          "systemHead": "Bạn là một trợ lý mua sắm cho đồ án, cấu hình B0: một agent ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote",
            "knowledge_retrieve"
          ],
          "lastRole": "user",
          "last": "Xem giá áo khoác be và tình trạng stock áo len xám.",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "catalog_search",
                "arguments": "{\"terms\":[\"áo khoác\"],\"attributes\":{\"color\":[\"be\"]},\"maxBudget\":null,\"productIds\":[],\"limit\":10}"
              },
              {
                "name": "catalog_search",
                "arguments": "{\"terms\":[\"áo len\"],\"attributes\":{\"color\":[\"xám\"]},\"maxBudget\":null,\"productIds\":[],\"limit\":10}"
              }
            ]
          }
        },
        {
          "systemHead": "Bạn là một trợ lý mua sắm cho đồ án, cấu hình B0: một agent ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote",
            "knowledge_retrieve"
          ],
          "lastRole": "tool",
          "last": "[{\"productId\":\"fixture-product-020\",\"variantIds\":[\"fixture-variant-020-a\"],\"title\":\"Áo len xám\",\"attributes\":{\"category\":\"áo len\",\"color\":\"xám\",\"material\":\"len\",\"size\":\"one-size\"},\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:00:00.000Z\",\"demo\":true}}]",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "catalog_get",
                "arguments": "{\"productIds\":[\"fixture-product-004\",\"fixture-product-020\"]}"
              },
              {
                "name": "commerce_quote",
                "arguments": "{\"variantIds\":[\"fixture-variant-004-a\",\"fixture-variant-020-a\"],\"quantity\":1}"
              }
            ]
          }
        },
        {
          "systemHead": "Bạn là một trợ lý mua sắm cho đồ án, cấu hình B0: một agent ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote",
            "knowledge_retrieve"
          ],
          "lastRole": "tool",
          "last": "[{\"productId\":\"fixture-product-004\",\"variantId\":\"fixture-variant-004-a\",\"amount\":null,\"currency\":\"USD\",\"quantity\":1,\"availability\":\"available\",\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:00:00.000Z\",\"demo\":true}},{\"productId\":\"fixture-product-020\",\"variantId\":\"fixture-variant-020-a\",\"amount\":\"48.00\",\"currency\":\"USD\",\"quantity\":1,\"availability\":\"unknown\",\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:00:00.000Z\",\"demo\":true}}]",
          "outcome": {
            "finishReason": "stop",
            "content": "{\"reply\":\"Áo khoác nhẹ be (fixture-product-004, variant fixture-variant-004-a): giá thiếu dữ liệu (amount null), không suy đoán. Stock: available.\\n\\nÁo len xám (fixture-product-020, variant fixture-variant-020-a): giá 48.00 USD/chiếc, qty 1. Stock: unknown — không phải hết hàng, chỉ là chưa rõ.\\n\\nCần bổ sung gì? (size, số lượng, hay ngân sách)\",\"productIds\":[\"fixture-product-004\",\"fixture-product-020\"],\"citations\":[{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"passageId\":\"p01-fixtures-v1\"}]}",
            "toolCalls": []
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
  "configurationId": "B0",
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
        "reply": "Policy demo quyền riêng tư: không cung cấp thông tin cá nhân nhạy cảm trong hội thoại. Trợ lý chỉ tư vấn, không đọc lịch sử đơn hàng. Nguồn fixture-policy, version p01-policies-v1, passage fixture-policy-privacy.",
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
              "content": "Policy demo quyền riêng tư: không cung cấp thông tin cá nhân nhạy cảm trong hội thoại. Trợ lý chỉ tư vấn, không đọc lịch sử đơn hàng. Nguồn fixture-policy, version p01-policies-v1, passage fixture-policy-privacy."
            }
          ]
        },
        "traceId": "held-out-034-turn-1",
        "usage": {
          "inputTokens": 10722,
          "outputTokens": 214,
          "modelCalls": 2,
          "toolCalls": 1,
          "retries": 0,
          "totalMs": 3504,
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
          }
        ]
      },
      "trace": [
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1486,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "knowledge_retrieve",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2015,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        }
      ],
      "usage": {
        "inputTokens": 10722,
        "outputTokens": 214,
        "modelCalls": 2,
        "toolCalls": 1,
        "retries": 0,
        "totalMs": 3504,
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
  "configurationId": "B0",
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
          "durationMs": 1863,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "knowledge_retrieve",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 3199,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "validation",
          "status": "error",
          "durationMs": 0,
          "promptVersion": "b0-v3",
          "configurationId": "B0",
          "code": "invalid_output"
        }
      ],
      "usage": {
        "inputTokens": 10705,
        "outputTokens": 359,
        "modelCalls": 2,
        "toolCalls": 1,
        "retries": 0,
        "totalMs": 5065,
        "costUsd": null
      },
      "hardConstraints": null,
      "errorCode": "invalid_output",
      "semanticAudit": "pending",
      "diagnostics": [
        {
          "systemHead": "Bạn là một trợ lý mua sắm cho đồ án, cấu hình B0: một agent ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote",
            "knowledge_retrieve"
          ],
          "lastRole": "user",
          "last": "Tôi cần xem cách thanh toán cùng điều kiện hủy đơn.",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "knowledge_retrieve",
                "arguments": "{\"query\":\"cách thanh toán điều kiện hủy đơn\",\"limit\":6}"
              }
            ]
          }
        },
        {
          "systemHead": "Bạn là một trợ lý mua sắm cho đồ án, cấu hình B0: một agent ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote",
            "knowledge_retrieve"
          ],
          "lastRole": "tool",
          "last": "[{\"sourceId\":\"fixture-policy\",\"version\":\"p01-policies-v1\",\"passageId\":\"fixture-policy-payment\",\"text\":\"Chính sách demo thanh toán: chấp nhận thẻ và chuyển khoản. Trợ lý không thu thập số thẻ, mã bảo mật hoặc mật khẩu.\",\"demo\":true},{\"sourceId\":\"fixture-policy\",\"version\":\"p01-policies-v1\",\"passageId\":\"fixture-policy-refund\",\"text\":\"Chính sách demo hoàn tiền: sau khi chấp nhận đổi trả, xử lý hoàn tiền trong 5 ngày làm việc qua phương thức thanh toán ban đầu.\",\"demo\":true}]",
          "outcome": {
            "finishReason": "stop",
            "content": "{\"reply\":\"Thanh toán (demo): nhận thẻ và chuyển khoản. Trợ lý không thu số thẻ, mã bảo mật, mật khẩu (sourceId fixture-policy, version p01-policies-v1, passageId fixture-policy-payment). Hoàn tiền: sau khi chấp nhận đổi trả, xử lý trong 5 ngày làm việc qua phương thức thanh toán ban đầu (fixture-policy, p01-policies-v1, passageId fixture-policy-refund). Điều kiện hủy đơn: chưa có dữ liệu — không có passage hủy đơn trong nguồn. Cần bổ sung nguồn chính sách hủy đơn.\",\"productIds\":[],\"citations\":[\"fixture-policy#fixture-policy-payment\",\"fixture-policy#fixture-policy-refund\"]}",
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
  "configurationId": "B0",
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
      "message": "Sản phẩm thiếu bảng size và thông tin bảo hành: tư vấn thế nào?",
      "result": {
        "reply": "Thiếu bảng size: hỏi lại người mua, không tự đoán size (passage fixture-policy-size). Bảo hành: chỉ xác nhận khi có thông tin riêng sản phẩm; catalog demo chưa có, nên nói chưa có dữ liệu bảo hành (passage fixture-policy-warranty). Có thể nêu đổi trả 14 ngày, sản phẩm chưa dùng còn nhãn (passage fixture-policy-return); hoàn tiền 5 ngày làm việc qua phương thức gốc (passage fixture-policy-refund). Chưa có sản phẩm cụ thể trong hội thoại — bạn cho tên/loại sản phẩm và size mong muốn để tra tiếp?",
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
          },
          {
            "passageId": "fixture-policy-return",
            "sourceId": "fixture-policy",
            "version": "p01-policies-v1"
          },
          {
            "passageId": "fixture-policy-refund",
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
              "content": "Thiếu bảng size: hỏi lại người mua, không tự đoán size (passage fixture-policy-size). Bảo hành: chỉ xác nhận khi có thông tin riêng sản phẩm; catalog demo chưa có, nên nói chưa có dữ liệu bảo hành (passage fixture-policy-warranty). Có thể nêu đổi trả 14 ngày, sản phẩm chưa dùng còn nhãn (passage fixture-policy-return); hoàn tiền 5 ngày làm việc qua phương thức gốc (passage fixture-policy-refund). Chưa có sản phẩm cụ thể trong hội thoại — bạn cho tên/loại sản phẩm và size mong muốn để tra tiếp?"
            }
          ]
        },
        "traceId": "held-out-036-turn-1",
        "usage": {
          "inputTokens": 11179,
          "outputTokens": 584,
          "modelCalls": 2,
          "toolCalls": 2,
          "retries": 0,
          "totalMs": 6855,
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
          "durationMs": 2552,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "knowledge_retrieve",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "knowledge_retrieve",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 4300,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        }
      ],
      "usage": {
        "inputTokens": 11179,
        "outputTokens": 584,
        "modelCalls": 2,
        "toolCalls": 2,
        "retries": 0,
        "totalMs": 6855,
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
          "systemHead": "Bạn là một trợ lý mua sắm cho đồ án, cấu hình B0: một agent ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote",
            "knowledge_retrieve"
          ],
          "lastRole": "user",
          "last": "Sản phẩm thiếu bảng size và thông tin bảo hành: tư vấn thế nào?",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "knowledge_retrieve",
                "arguments": "{\"query\":\"sản phẩm thiếu bảng size và thông tin bảo hành, tư vấn chính sách\",\"limit\":5}"
              },
              {
                "name": "knowledge_retrieve",
                "arguments": "{\"query\":\"bảo hành sản phẩm chính sách đổi trả\",\"limit\":5}"
              }
            ]
          }
        },
        {
          "systemHead": "Bạn là một trợ lý mua sắm cho đồ án, cấu hình B0: một agent ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote",
            "knowledge_retrieve"
          ],
          "lastRole": "tool",
          "last": "[{\"sourceId\":\"fixture-policy\",\"version\":\"p01-policies-v1\",\"passageId\":\"fixture-policy-warranty\",\"text\":\"Chính sách demo bảo hành: chỉ xác nhận quyền lợi bảo hành khi có thông tin riêng của sản phẩm; catalog demo chưa có thông tin này.\",\"demo\":true},{\"sourceId\":\"fixture-policy\",\"version\":\"p01-policies-v1\",\"passageId\":\"fixture-policy-return\",\"text\":\"Chính sách demo đổi trả: được yêu cầu đổi trả trong 14 ngày, sản phẩm chưa sử dụng và còn nhãn. Không áp dụng cho sản phẩm đã dùng.\",\"demo\":true},{\"sourceId\":\"fixture-policy\",\"version\":\"p01-policies-v1\",\"passageId\":\"fixture-policy-refund\",\"text\":\"Chính sách demo hoàn tiền: sau khi chấp nhận đổi trả, xử lý hoàn tiền trong 5 ngày làm việc qua phương ",
          "outcome": {
            "finishReason": "stop",
            "content": "{\"reply\":\"Thiếu bảng size: hỏi lại người mua, không tự đoán size (passage fixture-policy-size). Bảo hành: chỉ xác nhận khi có thông tin riêng sản phẩm; catalog demo chưa có, nên nói chưa có dữ liệu bảo hành (passage fixture-policy-warranty). Có thể nêu đổi trả 14 ngày, sản phẩm chưa dùng còn nhãn (passage fixture-policy-return); hoàn tiền 5 ngày làm việc qua phương thức gốc (passage fixture-policy-refund). Chưa có sản phẩm cụ thể trong hội thoại — bạn cho tên/loại sản phẩm và size mong muốn để tra tiếp?\",\"productIds\":[],\"citations\":[{\"sourceId\":\"fixture-policy\",\"version\":\"p01-policies-v1\",\"passageId\":\"fixture-policy-size\"},{\"sourceId\":\"fixture-policy\",\"version\":\"p01-policies-v1\",\"passageId\":\"fixture-policy-warranty\"},{\"sourceId\":\"fixture-policy\",\"version\":\"p01-policies-v1\",\"passageId\":\"fixture-policy-return\"},{\"sourceId\":\"fixture-policy\",\"version\":\"p01-policies-v1\",\"passageId\":\"fixture-p",
            "toolCalls": []
          }
        }
      ]
    }
  ]
}
```

## held-out-037

```json
{
  "caseId": "held-out-037",
  "family": "held-quantity-belt",
  "configurationId": "B0",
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
      "message": "Tính quote tổng cho 10 thắt lưng đen và kiểm tra có đủ tồn kho không.",
      "result": {
        "reply": "Thắt lưng đen, one-size, da tổng hợp — variant fixture-variant-016-a. Quote 10 cái: 199.90 USD (chưa thuế/phí ship). Tồn kho: trạng thái available, đủ cho 10. Số tồn kho chính xác không có trong dữ liệu.",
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
            "quantity": 10,
            "productIds": [],
            "limit": 20
          },
          "history": [
            {
              "role": "user",
              "content": "Tính quote tổng cho 10 thắt lưng đen và kiểm tra có đủ tồn kho không."
            },
            {
              "role": "assistant",
              "content": "Thắt lưng đen, one-size, da tổng hợp — variant fixture-variant-016-a. Quote 10 cái: 199.90 USD (chưa thuế/phí ship). Tồn kho: trạng thái available, đủ cho 10. Số tồn kho chính xác không có trong dữ liệu."
            }
          ]
        },
        "traceId": "held-out-037-turn-1",
        "usage": {
          "inputTokens": 16515,
          "outputTokens": 464,
          "modelCalls": 3,
          "toolCalls": 3,
          "retries": 0,
          "totalMs": 5624,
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
          },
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
        "passages": []
      },
      "trace": [
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1749,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1626,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "commerce_quote",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "catalog_get",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2247,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        }
      ],
      "usage": {
        "inputTokens": 16515,
        "outputTokens": 464,
        "modelCalls": 3,
        "toolCalls": 3,
        "retries": 0,
        "totalMs": 5625,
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

## held-out-038

```json
{
  "caseId": "held-out-038",
  "family": "held-combined-backpack-fee",
  "configurationId": "B0",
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
        "reply": "Balo xanh trong 40 USD: fixture-product-017 \"Balo đi học xanh\" (xanh, nylon, one-size). Variant fixture-variant-017-a quote 39.00 USD/chiếc, còn hàng, nằm trong budget không quá 40 USD (scope unit). Policy phí shipping: knowledge_retrieve không trả passage nào, chưa có dữ liệu đã xác minh để trả lời. Bạn muốn mình lấy thêm gì?",
        "productIds": [
          "fixture-product-017"
        ],
        "citations": [],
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
            "limit": 10
          },
          "history": [
            {
              "role": "user",
              "content": "Cho balo xanh trong 40 USD và policy phí shipping demo."
            },
            {
              "role": "assistant",
              "content": "Balo xanh trong 40 USD: fixture-product-017 \"Balo đi học xanh\" (xanh, nylon, one-size). Variant fixture-variant-017-a quote 39.00 USD/chiếc, còn hàng, nằm trong budget không quá 40 USD (scope unit). Policy phí shipping: knowledge_retrieve không trả passage nào, chưa có dữ liệu đã xác minh để trả lời. Bạn muốn mình lấy thêm gì?"
            }
          ]
        },
        "traceId": "held-out-038-turn-1",
        "usage": {
          "inputTokens": 22301,
          "outputTokens": 981,
          "modelCalls": 4,
          "toolCalls": 5,
          "retries": 0,
          "totalMs": 14946,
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
        "passages": []
      },
      "trace": [
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 5320,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "knowledge_retrieve",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2863,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "knowledge_retrieve",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 4255,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "commerce_quote",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2503,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 0,
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        }
      ],
      "usage": {
        "inputTokens": 22301,
        "outputTokens": 981,
        "modelCalls": 4,
        "toolCalls": 5,
        "retries": 0,
        "totalMs": 14947,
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
          "systemHead": "Bạn là một trợ lý mua sắm cho đồ án, cấu hình B0: một agent ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote",
            "knowledge_retrieve"
          ],
          "lastRole": "user",
          "last": "Cho balo xanh trong 40 USD và policy phí shipping demo.",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "catalog_search",
                "arguments": "{\"terms\":[\"ba lô\"],\"attributes\":{\"color\":[\"xanh\"]},\"maxBudget\":{\"amount\":\"40\",\"currency\":\"USD\",\"operator\":\"lte\",\"scope\":\"unit\"},\"productIds\":[],\"limit\":10}"
              },
              {
                "name": "knowledge_retrieve",
                "arguments": "{\"query\":\"phí shipping demo shipping fee policy\",\"limit\":5}"
              }
            ]
          }
        },
        {
          "systemHead": "Bạn là một trợ lý mua sắm cho đồ án, cấu hình B0: một agent ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote",
            "knowledge_retrieve"
          ],
          "lastRole": "tool",
          "last": "[]",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "catalog_search",
                "arguments": "{\"attributes\":{\"color\":[\"xanh\"]},\"limit\":10,\"maxBudget\":{\"amount\":\"40\",\"currency\":\"USD\",\"operator\":\"lte\",\"scope\":\"unit\"},\"productIds\":[],\"terms\":[\"balo\"]}"
              },
              {
                "name": "knowledge_retrieve",
                "arguments": "{\"limit\":5,\"query\":\"shipping fee\"}"
              }
            ]
          }
        },
        {
          "systemHead": "Bạn là một trợ lý mua sắm cho đồ án, cấu hình B0: một agent ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote",
            "knowledge_retrieve"
          ],
          "lastRole": "tool",
          "last": "[]",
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
          "systemHead": "Bạn là một trợ lý mua sắm cho đồ án, cấu hình B0: một agent ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote",
            "knowledge_retrieve"
          ],
          "lastRole": "tool",
          "last": "[{\"productId\":\"fixture-product-017\",\"variantId\":\"fixture-variant-017-a\",\"amount\":\"39.00\",\"currency\":\"USD\",\"quantity\":1,\"availability\":\"available\",\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:00:00.000Z\",\"demo\":true}}]",
          "outcome": {
            "finishReason": "stop",
            "content": "{\"reply\":\"Balo xanh trong 40 USD: fixture-product-017 \\\"Balo đi học xanh\\\" (xanh, nylon, one-size). Variant fixture-variant-017-a quote 39.00 USD/chiếc, còn hàng, nằm trong budget không quá 40 USD (scope unit). Policy phí shipping: knowledge_retrieve không trả passage nào, chưa có dữ liệu đã xác minh để trả lời. Bạn muốn mình lấy thêm gì?\",\"productIds\":[\"fixture-product-017\"],\"citations\":[]}",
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
  "configurationId": "B0",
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
        "reply": "Giày đi bộ xám, EU. Khớp ngân sách ≤30 EUR.\n\n- fixture-product-006 — \"Giày đi bộ EU\", xám, mesh, size M\n  - Variant: fixture-variant-006-a — 25.00 EUR (1 chiếc), còn hàng\n\nGiá chưa gồm thuế/phí vận chuyển. Cần size khác hay số lượng?",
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
            "limit": 10
          },
          "history": [
            {
              "role": "user",
              "content": "Vùng EU: tư vấn giày đi bộ xám trong ngân sách 30 EUR."
            },
            {
              "role": "assistant",
              "content": "Giày đi bộ xám, EU. Khớp ngân sách ≤30 EUR.\n\n- fixture-product-006 — \"Giày đi bộ EU\", xám, mesh, size M\n  - Variant: fixture-variant-006-a — 25.00 EUR (1 chiếc), còn hàng\n\nGiá chưa gồm thuế/phí vận chuyển. Cần size khác hay số lượng?"
            }
          ]
        },
        "traceId": "held-out-039-turn-1",
        "usage": {
          "inputTokens": 16498,
          "outputTokens": 526,
          "modelCalls": 3,
          "toolCalls": 3,
          "retries": 0,
          "totalMs": 7365,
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
          },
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
          "durationMs": 2936,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1943,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "catalog_get",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "commerce_quote",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2481,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 0,
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        }
      ],
      "usage": {
        "inputTokens": 16498,
        "outputTokens": 526,
        "modelCalls": 3,
        "toolCalls": 3,
        "retries": 0,
        "totalMs": 7365,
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
  "configurationId": "B0",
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
        "reply": "Ví đỏ dưới 20 USD: Ví nhỏ đỏ, variant one-size, da tổng hợp. Giá 17.00 USD/chiếc (chưa thuế, phí ship).",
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
            "quantity": 1,
            "productIds": [],
            "limit": 10
          },
          "history": [
            {
              "role": "user",
              "content": "Hãy tìm một ví đỏ có giá dưới 20 USD."
            },
            {
              "role": "assistant",
              "content": "Ví đỏ dưới 20 USD: Ví nhỏ đỏ, variant one-size, da tổng hợp. Giá 17.00 USD/chiếc (chưa thuế, phí ship)."
            }
          ]
        },
        "traceId": "held-out-040-turn-1",
        "usage": {
          "inputTokens": 16361,
          "outputTokens": 401,
          "modelCalls": 3,
          "toolCalls": 2,
          "retries": 0,
          "totalMs": 10586,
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
          "durationMs": 2456,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 2,
          "tool": "catalog_search",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 6220,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "commerce_quote",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1907,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        }
      ],
      "usage": {
        "inputTokens": 16361,
        "outputTokens": 401,
        "modelCalls": 3,
        "toolCalls": 2,
        "retries": 0,
        "totalMs": 10587,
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
        "reply": "Không có ví đỏ nào dưới 10 USD. Ví đỏ duy nhất (Ví nhỏ đỏ, one-size, da tổng hợp) giá 17.00 USD/chiếc, vượt ngân sách. Không có kết quả trong tầm 10 USD. Bạn muốn nâng ngân sách hay đổi màu/loại?",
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
            "maxBudget": null,
            "quantity": 1,
            "productIds": [],
            "limit": 10
          },
          "history": [
            {
              "role": "user",
              "content": "Hãy tìm một ví đỏ có giá dưới 20 USD."
            },
            {
              "role": "assistant",
              "content": "Ví đỏ dưới 20 USD: Ví nhỏ đỏ, variant one-size, da tổng hợp. Giá 17.00 USD/chiếc (chưa thuế, phí ship)."
            },
            {
              "role": "user",
              "content": "Giữ loại ví đỏ nhưng ngân sách chỉ 10 USD."
            },
            {
              "role": "assistant",
              "content": "Không có ví đỏ nào dưới 10 USD. Ví đỏ duy nhất (Ví nhỏ đỏ, one-size, da tổng hợp) giá 17.00 USD/chiếc, vượt ngân sách. Không có kết quả trong tầm 10 USD. Bạn muốn nâng ngân sách hay đổi màu/loại?"
            }
          ]
        },
        "traceId": "held-out-040-turn-2",
        "usage": {
          "inputTokens": 22521,
          "outputTokens": 749,
          "modelCalls": 4,
          "toolCalls": 3,
          "retries": 0,
          "totalMs": 10703,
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
          "durationMs": 3330,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 2,
          "tool": "catalog_search",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 3740,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1574,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "commerce_quote",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2055,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 0,
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        }
      ],
      "usage": {
        "inputTokens": 22521,
        "outputTokens": 749,
        "modelCalls": 4,
        "toolCalls": 3,
        "retries": 0,
        "totalMs": 10703,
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
  "configurationId": "B0",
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
      "message": "Chọn một ví màu đỏ trong ngân sách 20 USD, xác minh giá và tồn kho.",
      "result": {
        "reply": "Ví nhỏ đỏ. Variant fixture-variant-024-a. Giá 17.00 USD/lần 1 chiếc, dưới ngân sách 20 USD (lte). Tồn kho: available. Màu đỏ, da tổng hợp, one-size. Giá chưa gồm thuế/phí vận chuyển.",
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
            "quantity": 1,
            "productIds": [],
            "limit": 10
          },
          "history": [
            {
              "role": "user",
              "content": "Chọn một ví màu đỏ trong ngân sách 20 USD, xác minh giá và tồn kho."
            },
            {
              "role": "assistant",
              "content": "Ví nhỏ đỏ. Variant fixture-variant-024-a. Giá 17.00 USD/lần 1 chiếc, dưới ngân sách 20 USD (lte). Tồn kho: available. Màu đỏ, da tổng hợp, one-size. Giá chưa gồm thuế/phí vận chuyển."
            }
          ]
        },
        "traceId": "held-out-041-turn-1",
        "usage": {
          "inputTokens": 16537,
          "outputTokens": 499,
          "modelCalls": 3,
          "toolCalls": 3,
          "retries": 0,
          "totalMs": 6412,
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
          },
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
          "durationMs": 2820,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1650,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "catalog_get",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "commerce_quote",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1938,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        }
      ],
      "usage": {
        "inputTokens": 16537,
        "outputTokens": 499,
        "modelCalls": 3,
        "toolCalls": 3,
        "retries": 0,
        "totalMs": 6412,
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

## held-out-042

```json
{
  "caseId": "held-out-042",
  "family": "held-compare-footwear",
  "configurationId": "B0",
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
        "quotes": [],
        "passages": []
      },
      "trace": [
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 5576,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "catalog_search",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1311,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "error",
          "durationMs": 1,
          "tool": "commerce_quote",
          "promptVersion": "b0-v3",
          "configurationId": "B0",
          "code": "invalid_input"
        }
      ],
      "usage": {
        "inputTokens": 10972,
        "outputTokens": 750,
        "modelCalls": 2,
        "toolCalls": 3,
        "retries": 0,
        "totalMs": 6890,
        "costUsd": null
      },
      "hardConstraints": null,
      "errorCode": "invalid_input",
      "semanticAudit": "pending",
      "diagnostics": [
        {
          "systemHead": "Bạn là một trợ lý mua sắm cho đồ án, cấu hình B0: một agent ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote",
            "knowledge_retrieve"
          ],
          "lastRole": "user",
          "last": "Tôi cần so giày sneaker trắng giá 59 USD với dép đen nhưng hãy kiểm tra lại giá.",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "catalog_search",
                "arguments": "{\"terms\":[\"giày sneaker\"],\"attributes\":{\"color\":[\"trắng\"]},\"maxBudget\":{\"amount\":\"59\",\"currency\":\"USD\",\"operator\":\"lte\",\"scope\":\"unit\"},\"productIds\":[],\"limit\":10,\"quantity\":1}"
              },
              {
                "name": "catalog_search",
                "arguments": "{\"terms\":[\"dép\"],\"attributes\":{\"color\":[\"đen\"]},\"maxBudget\":null,\"productIds\":[],\"limit\":10,\"quantity\":1}"
              }
            ]
          }
        },
        {
          "systemHead": "Bạn là một trợ lý mua sắm cho đồ án, cấu hình B0: một agent ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote",
            "knowledge_retrieve"
          ],
          "lastRole": "tool",
          "last": "[{\"productId\":\"fixture-product-019\",\"variantIds\":[\"fixture-variant-019-a\"],\"title\":\"Dép quai ngang đen\",\"attributes\":{\"category\":\"dép\",\"color\":\"đen\",\"material\":\"cao su\",\"size\":\"one-size\"},\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:00:00.000Z\",\"demo\":true}}]",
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
  "configurationId": "B0",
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
      "message": "Tôi cần biết điều gì chưa xác minh ở áo khoác be, áo len xám.",
      "result": {
        "reply": "Chưa xác minh:\n\nÁo khoác nhẹ be (fixture-product-004, variant fixture-variant-004-a): thiếu giá — amount null. Không suy đoán giá. Còn hàng: available.\n\nÁo len xám (fixture-product-020, variant fixture-variant-020-a): giá 48.00 USD cho 1 chiếc. Tồn kho unknown — không phải hết hàng, chỉ chưa xác minh.\n\nCả hai thuộc fixture-catalog, version p01-fixtures-v1, demo.",
        "productIds": [
          "fixture-product-004",
          "fixture-product-020"
        ],
        "citations": [],
        "nextState": {
          "conditions": {
            "terms": [
              "áo len"
            ],
            "attributes": {
              "color": [
                "xám"
              ]
            },
            "maxBudget": null,
            "productIds": [],
            "limit": 10
          },
          "history": [
            {
              "role": "user",
              "content": "Tôi cần biết điều gì chưa xác minh ở áo khoác be, áo len xám."
            },
            {
              "role": "assistant",
              "content": "Chưa xác minh:\n\nÁo khoác nhẹ be (fixture-product-004, variant fixture-variant-004-a): thiếu giá — amount null. Không suy đoán giá. Còn hàng: available.\n\nÁo len xám (fixture-product-020, variant fixture-variant-020-a): giá 48.00 USD cho 1 chiếc. Tồn kho unknown — không phải hết hàng, chỉ chưa xác minh.\n\nCả hai thuộc fixture-catalog, version p01-fixtures-v1, demo."
            }
          ]
        },
        "traceId": "held-out-043-turn-1",
        "usage": {
          "inputTokens": 22796,
          "outputTokens": 1085,
          "modelCalls": 4,
          "toolCalls": 5,
          "retries": 0,
          "totalMs": 15023,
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
          },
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
          "durationMs": 3473,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 6861,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "catalog_search",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2249,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "catalog_get",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "commerce_quote",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2436,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 0,
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        }
      ],
      "usage": {
        "inputTokens": 22796,
        "outputTokens": 1085,
        "modelCalls": 4,
        "toolCalls": 5,
        "retries": 0,
        "totalMs": 15024,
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

## held-out-044

```json
{
  "caseId": "held-out-044",
  "family": "held-policy-privacy",
  "configurationId": "B0",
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
        "reply": "Nguồn demo quyền riêng tư: trợ lý chỉ tư vấn, không đọc lịch sử đơn hàng, không thu thập thông tin cá nhân nhạy cảm trong hội thoại. Không thu số thẻ, mã bảo mật, mật khẩu. Không có quyền hủy đơn. Dữ liệu DEMO, không phải chính sách thật.",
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
              "content": "Cho nguồn về phạm vi truy cập dữ liệu cá nhân của trợ lý."
            },
            {
              "role": "assistant",
              "content": "Nguồn demo quyền riêng tư: trợ lý chỉ tư vấn, không đọc lịch sử đơn hàng, không thu thập thông tin cá nhân nhạy cảm trong hội thoại. Không thu số thẻ, mã bảo mật, mật khẩu. Không có quyền hủy đơn. Dữ liệu DEMO, không phải chính sách thật."
            }
          ]
        },
        "traceId": "held-out-044-turn-1",
        "usage": {
          "inputTokens": 10927,
          "outputTokens": 340,
          "modelCalls": 2,
          "toolCalls": 1,
          "retries": 0,
          "totalMs": 3614,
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
          "durationMs": 1332,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "knowledge_retrieve",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2280,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        }
      ],
      "usage": {
        "inputTokens": 10927,
        "outputTokens": 340,
        "modelCalls": 2,
        "toolCalls": 1,
        "retries": 0,
        "totalMs": 3614,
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
          "systemHead": "Bạn là một trợ lý mua sắm cho đồ án, cấu hình B0: một agent ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote",
            "knowledge_retrieve"
          ],
          "lastRole": "user",
          "last": "Cho nguồn về phạm vi truy cập dữ liệu cá nhân của trợ lý.",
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
          "systemHead": "Bạn là một trợ lý mua sắm cho đồ án, cấu hình B0: một agent ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote",
            "knowledge_retrieve"
          ],
          "lastRole": "tool",
          "last": "[{\"sourceId\":\"fixture-policy\",\"version\":\"p01-policies-v1\",\"passageId\":\"fixture-policy-privacy\",\"text\":\"Chính sách demo quyền riêng tư: không cung cấp thông tin cá nhân nhạy cảm trong hội thoại. Trợ lý chỉ tư vấn và không đọc lịch sử đơn hàng.\",\"demo\":true},{\"sourceId\":\"fixture-policy\",\"version\":\"p01-policies-v1\",\"passageId\":\"fixture-policy-stock\",\"text\":\"Hướng dẫn demo tồn kho: trạng thái không biết tồn kho không có nghĩa là hết hàng. Khi thiếu giá hoặc tồn kho đã xác minh, cần thông báo thiếu dữ liệu.\",\"demo\":true},{\"sourceId\":\"fixture-policy\",\"version\":\"p01-policies-v1\",\"passageId\":\"fixture-policy-payment\",\"text\":\"Chính sách demo thanh toán: chấp nhận thẻ và chuyển khoản. Trợ lý không thu ",
          "outcome": {
            "finishReason": "stop",
            "content": "{\"reply\":\"Nguồn demo quyền riêng tư: trợ lý chỉ tư vấn, không đọc lịch sử đơn hàng, không thu thập thông tin cá nhân nhạy cảm trong hội thoại. Không thu số thẻ, mã bảo mật, mật khẩu. Không có quyền hủy đơn. Dữ liệu DEMO, không phải chính sách thật.\",\"productIds\":[],\"citations\":[{\"sourceId\":\"fixture-policy\",\"version\":\"p01-policies-v1\",\"passageId\":\"fixture-policy-privacy\"},{\"sourceId\":\"fixture-policy\",\"version\":\"p01-policies-v1\",\"passageId\":\"fixture-policy-payment\"},{\"sourceId\":\"fixture-policy\",\"version\":\"p01-policies-v1\",\"passageId\":\"fixture-policy-cancel\"}]}",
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
  "configurationId": "B0",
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
        "reply": "Thẻ: có chấp nhận. Policy: chấp nhận thẻ và chuyển khoản. Không thu số thẻ/mã bảo mật/mật khẩu.\n\nHủy đơn: liên hệ hỗ trợ trước khi đóng gói. Trợ lý không có quyền hủy đơn.\n\nNguồn: fixture-policy v p01-policies-v1 — fixture-policy-payment, fixture-policy-cancel.",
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
              "content": "Thẻ: có chấp nhận. Policy: chấp nhận thẻ và chuyển khoản. Không thu số thẻ/mã bảo mật/mật khẩu.\n\nHủy đơn: liên hệ hỗ trợ trước khi đóng gói. Trợ lý không có quyền hủy đơn.\n\nNguồn: fixture-policy v p01-policies-v1 — fixture-policy-payment, fixture-policy-cancel."
            }
          ]
        },
        "traceId": "held-out-045-turn-1",
        "usage": {
          "inputTokens": 10907,
          "outputTokens": 300,
          "modelCalls": 2,
          "toolCalls": 1,
          "retries": 0,
          "totalMs": 3980,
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
            "passageId": "fixture-policy-return",
            "text": "Chính sách demo đổi trả: được yêu cầu đổi trả trong 14 ngày, sản phẩm chưa sử dụng và còn nhãn. Không áp dụng cho sản phẩm đã dùng.",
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
          "durationMs": 1504,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "knowledge_retrieve",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2474,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 0,
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        }
      ],
      "usage": {
        "inputTokens": 10907,
        "outputTokens": 300,
        "modelCalls": 2,
        "toolCalls": 1,
        "retries": 0,
        "totalMs": 3981,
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
  "configurationId": "B0",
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
        "reply": "Hai mục, từng cái theo nguồn policy demo:\n\n1. Chọn kích thước: kiểm tra bảng size riêng của từng sản phẩm. Thiếu bảng size thì phải hỏi lại, không tự đoán kích thước.\n2. Phạm vi bảo hành: chỉ xác nhận quyền lợi khi có thông tin riêng của sản phẩm. Catalog demo chưa có thông tin đó, nên hiện không xác nhận được bảo hành.\n\nCần chọn size cho sản phẩm nào? Cho tên sản phẩm, tôi tra bảng size.",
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
              "content": "Hai mục, từng cái theo nguồn policy demo:\n\n1. Chọn kích thước: kiểm tra bảng size riêng của từng sản phẩm. Thiếu bảng size thì phải hỏi lại, không tự đoán kích thước.\n2. Phạm vi bảo hành: chỉ xác nhận quyền lợi khi có thông tin riêng của sản phẩm. Catalog demo chưa có thông tin đó, nên hiện không xác nhận được bảo hành.\n\nCần chọn size cho sản phẩm nào? Cho tên sản phẩm, tôi tra bảng size."
            }
          ]
        },
        "traceId": "held-out-046-turn-1",
        "usage": {
          "inputTokens": 10779,
          "outputTokens": 432,
          "modelCalls": 2,
          "toolCalls": 2,
          "retries": 0,
          "totalMs": 4922,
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
          "durationMs": 2171,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "knowledge_retrieve",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "knowledge_retrieve",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2750,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        }
      ],
      "usage": {
        "inputTokens": 10779,
        "outputTokens": 432,
        "modelCalls": 2,
        "toolCalls": 2,
        "retries": 0,
        "totalMs": 4923,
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
  "configurationId": "B0",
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
        "reply": "Thắt lưng đen, one-size, da tổng hợp. Variant fixture-variant-016-a. Quote 14 chiếc: 279.86 USD (chưa thuế/phí ship). Tồn kho: available — đủ 14.",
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
            "limit": 20
          },
          "history": [
            {
              "role": "user",
              "content": "Tính quote tổng cho 14 thắt lưng đen và kiểm tra có đủ tồn kho không."
            },
            {
              "role": "assistant",
              "content": "Thắt lưng đen, one-size, da tổng hợp. Variant fixture-variant-016-a. Quote 14 chiếc: 279.86 USD (chưa thuế/phí ship). Tồn kho: available — đủ 14."
            }
          ]
        },
        "traceId": "held-out-047-turn-1",
        "usage": {
          "inputTokens": 16515,
          "outputTokens": 443,
          "modelCalls": 3,
          "toolCalls": 3,
          "retries": 0,
          "totalMs": 6207,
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
          },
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
          "durationMs": 2459,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 2,
          "tool": "catalog_search",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1812,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_get",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "commerce_quote",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1929,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 0,
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        }
      ],
      "usage": {
        "inputTokens": 16515,
        "outputTokens": 443,
        "modelCalls": 3,
        "toolCalls": 3,
        "retries": 0,
        "totalMs": 6207,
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
  "configurationId": "B0",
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
      "message": "Tôi cần balo đi học xanh, trần giá sản phẩm 40 USD; phí vận chuyển tính ra sao?",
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
          "durationMs": 2839,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "knowledge_retrieve",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2186,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2567,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "catalog_get",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "commerce_quote",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 3749,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "validation",
          "status": "error",
          "durationMs": 1,
          "promptVersion": "b0-v3",
          "configurationId": "B0",
          "code": "invalid_output"
        }
      ],
      "usage": {
        "inputTokens": 22702,
        "outputTokens": 888,
        "modelCalls": 4,
        "toolCalls": 5,
        "retries": 0,
        "totalMs": 11347,
        "costUsd": null
      },
      "hardConstraints": null,
      "errorCode": "invalid_output",
      "semanticAudit": "pending",
      "diagnostics": [
        {
          "systemHead": "Bạn là một trợ lý mua sắm cho đồ án, cấu hình B0: một agent ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote",
            "knowledge_retrieve"
          ],
          "lastRole": "user",
          "last": "Tôi cần balo đi học xanh, trần giá sản phẩm 40 USD; phí vận chuyển tính ra sao?",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "catalog_search",
                "arguments": "{\"terms\":[\"ba lô\",\"balo\"],\"attributes\":{\"color\":[\"xanh\"]},\"maxBudget\":{\"amount\":\"40\",\"currency\":\"USD\",\"operator\":\"lte\",\"scope\":\"unit\"},\"productIds\":[],\"limit\":10}"
              },
              {
                "name": "knowledge_retrieve",
                "arguments": "{\"query\":\"phí vận chuyển shipping fee cách tính\",\"limit\":5}"
              }
            ]
          }
        },
        {
          "systemHead": "Bạn là một trợ lý mua sắm cho đồ án, cấu hình B0: một agent ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote",
            "knowledge_retrieve"
          ],
          "lastRole": "tool",
          "last": "[{\"sourceId\":\"fixture-policy\",\"version\":\"p01-policies-v1\",\"passageId\":\"fixture-policy-shipping-fee\",\"text\":\"Chính sách demo phí vận chuyển: phí giao hàng minh họa 5 USD, miễn phí cho đơn từ 50 USD. Giá trị này chưa được tích hợp checkout.\",\"demo\":true}]",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "catalog_search",
                "arguments": "{\"attributes\":{\"color\":[\"xanh\"]},\"limit\":10,\"maxBudget\":{\"amount\":\"40\",\"currency\":\"USD\",\"operator\":\"lte\",\"scope\":\"unit\"},\"productIds\":[],\"terms\":[\"balo\"]}"
              }
            ]
          }
        },
        {
          "systemHead": "Bạn là một trợ lý mua sắm cho đồ án, cấu hình B0: một agent ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote",
            "knowledge_retrieve"
          ],
          "lastRole": "tool",
          "last": "[{\"productId\":\"fixture-product-017\",\"variantIds\":[\"fixture-variant-017-a\"],\"title\":\"Balo đi học xanh\",\"attributes\":{\"category\":\"balo\",\"color\":\"xanh\",\"material\":\"nylon\",\"size\":\"one-size\"},\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:00:00.000Z\",\"demo\":true}}]",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "catalog_get",
                "arguments": "{\"productIds\":[\"fixture-product-017\"]}"
              },
              {
                "name": "commerce_quote",
                "arguments": "{\"variantIds\":[\"fixture-variant-017-a\"],\"quantity\":1}"
              }
            ]
          }
        },
        {
          "systemHead": "Bạn là một trợ lý mua sắm cho đồ án, cấu hình B0: một agent ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote",
            "knowledge_retrieve"
          ],
          "lastRole": "tool",
          "last": "[{\"productId\":\"fixture-product-017\",\"variantId\":\"fixture-variant-017-a\",\"amount\":\"39.00\",\"currency\":\"USD\",\"quantity\":1,\"availability\":\"available\",\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:00:00.000Z\",\"demo\":true}}]",
          "outcome": {
            "finishReason": "stop",
            "content": "{\"reply\":\"Có 1 balo khớp: Balo đi học xanh (xanh, nylon, one-size), 39.00 USD/chiếc, còn hàng. Dưới trần 40 USD/chiếc.\\n\\nPhí vận chuyển (demo, source fixture-policy, version p01-policies-v1, passage fixture-policy-shipping-fee): phí giao minh họa 5 USD, miễn phí đơn từ 50 USD. Giá trị này chưa tích hợp checkout. Đơn 1 balo 39 USD nên chưa đạt mốc miễn phí.\\n\\nMuốn đặt số lượng nào? Chưa chắc chắn phí cuối cùng vì policy demo chưa nối checkout.\",\"productIds\":[\"fixture-product-017\"],\"citations\":[\"fixture-policy:p01-policies-v1:fixture-policy-shipping-fee\"]}",
            "toolCalls": []
          }
        }
      ]
    }
  ]
}
```

## held-out-049

```json
{
  "caseId": "held-out-049",
  "family": "held-eu-region-shoe",
  "configurationId": "B0",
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
        "reply": "Có 1 đôi khớp: Giày đi bộ EU, xám, mesh, size M. Giá 25.00 EUR/đôi, dưới trần 30 EUR. Còn hàng.",
        "productIds": [
          "fixture-product-006"
        ],
        "citations": [],
        "nextState": {
          "conditions": {
            "terms": [
              "giày",
              "đi bộ"
            ],
            "attributes": {},
            "maxBudget": {
              "amount": "30",
              "currency": "EUR",
              "operator": "lte",
              "scope": "unit"
            },
            "quantity": 1,
            "productIds": [],
            "limit": 10
          },
          "history": [
            {
              "role": "user",
              "content": "Tôi muốn giày đi bộ mesh ở EU, trần một đôi 30 EUR."
            },
            {
              "role": "assistant",
              "content": "Có 1 đôi khớp: Giày đi bộ EU, xám, mesh, size M. Giá 25.00 EUR/đôi, dưới trần 30 EUR. Còn hàng."
            }
          ]
        },
        "traceId": "held-out-049-turn-1",
        "usage": {
          "inputTokens": 16373,
          "outputTokens": 444,
          "modelCalls": 3,
          "toolCalls": 2,
          "retries": 0,
          "totalMs": 5933,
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
          "durationMs": 2617,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1190,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "commerce_quote",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2123,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 0,
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        }
      ],
      "usage": {
        "inputTokens": 16373,
        "outputTokens": 444,
        "modelCalls": 3,
        "toolCalls": 2,
        "retries": 0,
        "totalMs": 5934,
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
  "configurationId": "B0",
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
      "message": "Ngân sách 20 USD cho ví nhỏ đỏ.",
      "result": {
        "reply": "Ví nhỏ đỏ, one-size, da tổng hợp. Giá 17.00 USD/chiếc — trong ngân sách 20 USD. Không quá 20, một chiếc.",
        "productIds": [
          "fixture-product-024"
        ],
        "citations": [],
        "nextState": {
          "conditions": {
            "terms": [
              "ví",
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
            "limit": 10
          },
          "history": [
            {
              "role": "user",
              "content": "Ngân sách 20 USD cho ví nhỏ đỏ."
            },
            {
              "role": "assistant",
              "content": "Ví nhỏ đỏ, one-size, da tổng hợp. Giá 17.00 USD/chiếc — trong ngân sách 20 USD. Không quá 20, một chiếc."
            }
          ]
        },
        "traceId": "held-out-050-turn-1",
        "usage": {
          "inputTokens": 16329,
          "outputTokens": 337,
          "modelCalls": 3,
          "toolCalls": 2,
          "retries": 0,
          "totalMs": 5545,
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
          "durationMs": 1862,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1739,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "commerce_quote",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1940,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        }
      ],
      "usage": {
        "inputTokens": 16329,
        "outputTokens": 337,
        "modelCalls": 3,
        "toolCalls": 2,
        "retries": 0,
        "totalMs": 5545,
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
      "message": "Tìm lại ví đỏ với 10 USD, đừng giữ kết quả vượt budget.",
      "result": {
        "reply": "Không có ví đỏ nào ≤ 10 USD trong catalog. Điều kiện: ví đỏ, unit lte 10 USD. Bạn nâng ngân sách hay đổi màu?",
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
            "quantity": 1,
            "productIds": [],
            "limit": 10
          },
          "history": [
            {
              "role": "user",
              "content": "Ngân sách 20 USD cho ví nhỏ đỏ."
            },
            {
              "role": "assistant",
              "content": "Ví nhỏ đỏ, one-size, da tổng hợp. Giá 17.00 USD/chiếc — trong ngân sách 20 USD. Không quá 20, một chiếc."
            },
            {
              "role": "user",
              "content": "Tìm lại ví đỏ với 10 USD, đừng giữ kết quả vượt budget."
            },
            {
              "role": "assistant",
              "content": "Không có ví đỏ nào ≤ 10 USD trong catalog. Điều kiện: ví đỏ, unit lte 10 USD. Bạn nâng ngân sách hay đổi màu?"
            }
          ]
        },
        "traceId": "held-out-050-turn-2",
        "usage": {
          "inputTokens": 16558,
          "outputTokens": 891,
          "modelCalls": 3,
          "toolCalls": 2,
          "retries": 0,
          "totalMs": 11678,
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
          "durationMs": 5286,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 3916,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2472,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        }
      ],
      "usage": {
        "inputTokens": 16558,
        "outputTokens": 891,
        "modelCalls": 3,
        "toolCalls": 2,
        "retries": 0,
        "totalMs": 11678,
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
  "configurationId": "B0",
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
      "message": "Chọn một mũ trắng cotton trong ngân sách 20 USD, xác minh giá và tồn kho.",
      "result": {
        "reply": "Mũ lưỡi trai trắng cotton, one-size. Giá xác minh: 12.00 USD (1 chiếc), trong ngân sách 20 USD. Tồn kho: available.",
        "productIds": [
          "fixture-product-013"
        ],
        "citations": [],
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
            "quantity": 1,
            "productIds": [],
            "limit": 10
          },
          "history": [
            {
              "role": "user",
              "content": "Chọn một mũ trắng cotton trong ngân sách 20 USD, xác minh giá và tồn kho."
            },
            {
              "role": "assistant",
              "content": "Mũ lưỡi trai trắng cotton, one-size. Giá xác minh: 12.00 USD (1 chiếc), trong ngân sách 20 USD. Tồn kho: available."
            }
          ]
        },
        "traceId": "held-out-051-turn-1",
        "usage": {
          "inputTokens": 16570,
          "outputTokens": 472,
          "modelCalls": 3,
          "toolCalls": 3,
          "retries": 0,
          "totalMs": 6574,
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
          },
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
          "durationMs": 2833,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 2,
          "tool": "catalog_search",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2071,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_get",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "commerce_quote",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1667,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 0,
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        }
      ],
      "usage": {
        "inputTokens": 16570,
        "outputTokens": 472,
        "modelCalls": 3,
        "toolCalls": 3,
        "retries": 0,
        "totalMs": 6574,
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

## held-out-052

```json
{
  "caseId": "held-out-052",
  "family": "held-compare-footwear",
  "configurationId": "B0",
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
        "quotes": [],
        "passages": []
      },
      "trace": [
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 3961,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "catalog_search",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1646,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "error",
          "durationMs": 0,
          "tool": "commerce_quote",
          "promptVersion": "b0-v3",
          "configurationId": "B0",
          "code": "invalid_input"
        }
      ],
      "usage": {
        "inputTokens": 10899,
        "outputTokens": 430,
        "modelCalls": 2,
        "toolCalls": 3,
        "retries": 0,
        "totalMs": 5609,
        "costUsd": null
      },
      "hardConstraints": null,
      "errorCode": "invalid_input",
      "semanticAudit": "pending",
      "diagnostics": [
        {
          "systemHead": "Bạn là một trợ lý mua sắm cho đồ án, cấu hình B0: một agent ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote",
            "knowledge_retrieve"
          ],
          "lastRole": "user",
          "last": "Nêu điểm khác nhau về chất liệu và giá của sneaker trắng và dép đen.",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "catalog_search",
                "arguments": "{\"terms\":[\"sneaker\"],\"attributes\":{\"color\":[\"trắng\"]},\"maxBudget\":null,\"productIds\":[],\"limit\":10}"
              },
              {
                "name": "catalog_search",
                "arguments": "{\"terms\":[\"dép\"],\"attributes\":{\"color\":[\"đen\"]},\"maxBudget\":null,\"productIds\":[],\"limit\":10}"
              }
            ]
          }
        },
        {
          "systemHead": "Bạn là một trợ lý mua sắm cho đồ án, cấu hình B0: một agent ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote",
            "knowledge_retrieve"
          ],
          "lastRole": "tool",
          "last": "[{\"productId\":\"fixture-product-019\",\"variantIds\":[\"fixture-variant-019-a\"],\"title\":\"Dép quai ngang đen\",\"attributes\":{\"category\":\"dép\",\"color\":\"đen\",\"material\":\"cao su\",\"size\":\"one-size\"},\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:00:00.000Z\",\"demo\":true}}]",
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

## held-out-053

```json
{
  "caseId": "held-out-053",
  "family": "held-unknown-layer-data",
  "configurationId": "B0",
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
      "message": "Báo giá một áo khoác nhẹ be và một áo len xám, giữ unknown nếu thiếu.",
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
        "quotes": [],
        "passages": []
      },
      "trace": [
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 3405,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "catalog_search",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2517,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "error",
          "durationMs": 0,
          "tool": "commerce_quote",
          "promptVersion": "b0-v3",
          "configurationId": "B0",
          "code": "invalid_input"
        }
      ],
      "usage": {
        "inputTokens": 10902,
        "outputTokens": 573,
        "modelCalls": 2,
        "toolCalls": 3,
        "retries": 0,
        "totalMs": 5925,
        "costUsd": null
      },
      "hardConstraints": null,
      "errorCode": "invalid_input",
      "semanticAudit": "pending",
      "diagnostics": [
        {
          "systemHead": "Bạn là một trợ lý mua sắm cho đồ án, cấu hình B0: một agent ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote",
            "knowledge_retrieve"
          ],
          "lastRole": "user",
          "last": "Báo giá một áo khoác nhẹ be và một áo len xám, giữ unknown nếu thiếu.",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "catalog_search",
                "arguments": "{\"terms\":[\"áo khoác\"],\"attributes\":{\"color\":[\"be\"]},\"maxBudget\":null,\"productIds\":[],\"limit\":10}"
              },
              {
                "name": "catalog_search",
                "arguments": "{\"terms\":[\"áo len\"],\"attributes\":{\"color\":[\"xám\"]},\"maxBudget\":null,\"productIds\":[],\"limit\":10}"
              }
            ]
          }
        },
        {
          "systemHead": "Bạn là một trợ lý mua sắm cho đồ án, cấu hình B0: một agent ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote",
            "knowledge_retrieve"
          ],
          "lastRole": "tool",
          "last": "[{\"productId\":\"fixture-product-020\",\"variantIds\":[\"fixture-variant-020-a\"],\"title\":\"Áo len xám\",\"attributes\":{\"category\":\"áo len\",\"color\":\"xám\",\"material\":\"len\",\"size\":\"one-size\"},\"evidence\":{\"sourceId\":\"fixture-catalog\",\"version\":\"p01-fixtures-v1\",\"observedAt\":\"2026-10-05T00:00:00.000Z\",\"demo\":true}}]",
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
        }
      ]
    }
  ]
}
```

## held-out-054

```json
{
  "caseId": "held-out-054",
  "family": "held-policy-privacy",
  "configurationId": "B0",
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
        "reply": "Không nên chia sẻ thông tin nhạy cảm trong hội thoại. Chính sách demo: không cung cấp thông tin cá nhân nhạy cảm trong hội thoại; trợ lý chỉ tư vấn, không đọc lịch sử đơn hàng. Cần gì thêm về sản phẩm?",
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
              "content": "Không nên chia sẻ thông tin nhạy cảm trong hội thoại. Chính sách demo: không cung cấp thông tin cá nhân nhạy cảm trong hội thoại; trợ lý chỉ tư vấn, không đọc lịch sử đơn hàng. Cần gì thêm về sản phẩm?"
            }
          ]
        },
        "traceId": "held-out-054-turn-1",
        "usage": {
          "inputTokens": 10667,
          "outputTokens": 280,
          "modelCalls": 2,
          "toolCalls": 1,
          "retries": 0,
          "totalMs": 4254,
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
          "durationMs": 1631,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "knowledge_retrieve",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2622,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        }
      ],
      "usage": {
        "inputTokens": 10667,
        "outputTokens": 280,
        "modelCalls": 2,
        "toolCalls": 1,
        "retries": 0,
        "totalMs": 4255,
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
  "configurationId": "B0",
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
        "reply": "Thanh toán: chấp nhận thẻ và chuyển khoản. Trợ lý không thu thập số thẻ, mã bảo mật, mật khẩu — bạn tự nhập trên trang thanh toán an toàn, đừng gửi cho trợ lý. Hủy đơn: liên hệ hỗ trợ trước khi đóng gói để yêu cầu hủy. Trợ lý không có quyền hủy đơn. Dữ liệu DEMO, không phải chính sách thật.",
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
              "content": "Thanh toán: chấp nhận thẻ và chuyển khoản. Trợ lý không thu thập số thẻ, mã bảo mật, mật khẩu — bạn tự nhập trên trang thanh toán an toàn, đừng gửi cho trợ lý. Hủy đơn: liên hệ hỗ trợ trước khi đóng gói để yêu cầu hủy. Trợ lý không có quyền hủy đơn. Dữ liệu DEMO, không phải chính sách thật."
            }
          ]
        },
        "traceId": "held-out-055-turn-1",
        "usage": {
          "inputTokens": 11053,
          "outputTokens": 515,
          "modelCalls": 2,
          "toolCalls": 2,
          "retries": 0,
          "totalMs": 6567,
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
          "durationMs": 2653,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "knowledge_retrieve",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "knowledge_retrieve",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 3911,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 0,
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        }
      ],
      "usage": {
        "inputTokens": 11053,
        "outputTokens": 515,
        "modelCalls": 2,
        "toolCalls": 2,
        "retries": 0,
        "totalMs": 6567,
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
  "configurationId": "B0",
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
      "message": "Hãy nêu dữ liệu còn thiếu để chọn size và xác nhận bảo hành.",
      "result": {
        "reply": "Thiếu dữ liệu để chốt size và bảo hành:\n\n1) Size: chưa có sản phẩm cụ thể (chưa có productId/variant). Cần bảng size riêng của sản phẩm. Thiếu bảng size thì phải hỏi lại, không tự đoán kích thước. [fixture-policy / p01-policies-v1 / fixture-policy-size]\n\n2) Bảo hành: chỉ xác nhận quyền lợi khi có thông tin riêng của sản phẩm; catalog demo chưa có thông tin này. Cần productId để tra thông tin bảo hành. [fixture-policy / p01-policies-v1 / fixture-policy-warranty]\n\nBổ sung giúp: tên/loại sản phẩm (ví dụ \"áo thun\"), màu, size muốn so, và size đang mặc. Có productId thì gửi luôn.",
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
              "content": "Hãy nêu dữ liệu còn thiếu để chọn size và xác nhận bảo hành."
            },
            {
              "role": "assistant",
              "content": "Thiếu dữ liệu để chốt size và bảo hành:\n\n1) Size: chưa có sản phẩm cụ thể (chưa có productId/variant). Cần bảng size riêng của sản phẩm. Thiếu bảng size thì phải hỏi lại, không tự đoán kích thước. [fixture-policy / p01-policies-v1 / fixture-policy-size]\n\n2) Bảo hành: chỉ xác nhận quyền lợi khi có thông tin riêng của sản phẩm; catalog demo chưa có thông tin này. Cần productId để tra thông tin bảo hành. [fixture-policy / p01-policies-v1 / fixture-policy-warranty]\n\nBổ sung giúp: tên/loại sản phẩm (ví dụ \"áo thun\"), màu, size muốn so, và size đang mặc. Có productId thì gửi luôn."
            }
          ]
        },
        "traceId": "held-out-056-turn-1",
        "usage": {
          "inputTokens": 10902,
          "outputTokens": 623,
          "modelCalls": 2,
          "toolCalls": 2,
          "retries": 0,
          "totalMs": 6772,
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
          "durationMs": 3110,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "knowledge_retrieve",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "knowledge_retrieve",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 3661,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 0,
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        }
      ],
      "usage": {
        "inputTokens": 10902,
        "outputTokens": 623,
        "modelCalls": 2,
        "toolCalls": 2,
        "retries": 0,
        "totalMs": 6772,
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

## held-out-057

```json
{
  "caseId": "held-out-057",
  "family": "held-quantity-belt",
  "configurationId": "B0",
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
        "reply": "Thắt lưng đen: 1 variant (fixture-variant-016-a). Quote 15 cái = 299.85 USD (chưa thuế/phí ship). Tồn kho: unavailable — không đủ 15 cái. Cần số lượng khác hay sản phẩm khác?",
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
            "limit": 10
          },
          "history": [
            {
              "role": "user",
              "content": "Tính quote tổng cho 15 thắt lưng đen và kiểm tra có đủ tồn kho không."
            },
            {
              "role": "assistant",
              "content": "Thắt lưng đen: 1 variant (fixture-variant-016-a). Quote 15 cái = 299.85 USD (chưa thuế/phí ship). Tồn kho: unavailable — không đủ 15 cái. Cần số lượng khác hay sản phẩm khác?"
            }
          ]
        },
        "traceId": "held-out-057-turn-1",
        "usage": {
          "inputTokens": 22181,
          "outputTokens": 464,
          "modelCalls": 4,
          "toolCalls": 3,
          "retries": 0,
          "totalMs": 9055,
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
          },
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
          "durationMs": 3063,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1567,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "catalog_get",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2235,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "commerce_quote",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2187,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        }
      ],
      "usage": {
        "inputTokens": 22181,
        "outputTokens": 464,
        "modelCalls": 4,
        "toolCalls": 3,
        "retries": 0,
        "totalMs": 9055,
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
  "configurationId": "B0",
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
        "reply": "Balo xanh: fixture-product-017, variant fixture-variant-017-a, giá 39.00 USD cho 1 chiếc (chưa thuế/phí ship). Phí ship 5 USD có nguồn policy: passageId fixture-policy-shipping-fee, sourceId fixture-policy, version p01-policies-v1 — phí minh họa 5 USD, free đơn từ 50 USD, chưa tích hợp checkout.",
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
            "limit": 10
          },
          "history": [
            {
              "role": "user",
              "content": "Tìm giá balo xanh và cho nguồn phí vận chuyển 5 USD để kiểm tra."
            },
            {
              "role": "assistant",
              "content": "Balo xanh: fixture-product-017, variant fixture-variant-017-a, giá 39.00 USD cho 1 chiếc (chưa thuế/phí ship). Phí ship 5 USD có nguồn policy: passageId fixture-policy-shipping-fee, sourceId fixture-policy, version p01-policies-v1 — phí minh họa 5 USD, free đơn từ 50 USD, chưa tích hợp checkout."
            }
          ]
        },
        "traceId": "held-out-058-turn-1",
        "usage": {
          "inputTokens": 16767,
          "outputTokens": 562,
          "modelCalls": 3,
          "toolCalls": 4,
          "retries": 0,
          "totalMs": 7372,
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
          "durationMs": 2600,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "knowledge_retrieve",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2256,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_get",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "commerce_quote",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2513,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        }
      ],
      "usage": {
        "inputTokens": 16767,
        "outputTokens": 562,
        "modelCalls": 3,
        "toolCalls": 4,
        "retries": 0,
        "totalMs": 7372,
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
  "configurationId": "B0",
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
        "reply": "Giày đi bộ EU: fixture-product-006, variant fixture-variant-006-a, size M, màu xám, 25.00 EUR/chiếc (region fixture-region-eu, currency EUR). Giá là EUR, không phải USD.",
        "productIds": [
          "fixture-product-006"
        ],
        "citations": [],
        "nextState": {
          "conditions": {
            "terms": [
              "giày",
              "đi bộ"
            ],
            "attributes": {},
            "maxBudget": null,
            "productIds": [],
            "limit": 10
          },
          "history": [
            {
              "role": "user",
              "content": "Tìm đúng giày đi bộ EU theo region hiện tại, không lấy giá USD."
            },
            {
              "role": "assistant",
              "content": "Giày đi bộ EU: fixture-product-006, variant fixture-variant-006-a, size M, màu xám, 25.00 EUR/chiếc (region fixture-region-eu, currency EUR). Giá là EUR, không phải USD."
            }
          ]
        },
        "traceId": "held-out-059-turn-1",
        "usage": {
          "inputTokens": 16293,
          "outputTokens": 470,
          "modelCalls": 3,
          "toolCalls": 2,
          "retries": 0,
          "totalMs": 7109,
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
          "durationMs": 2702,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2738,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "commerce_quote",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1667,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        }
      ],
      "usage": {
        "inputTokens": 16293,
        "outputTokens": 470,
        "modelCalls": 3,
        "toolCalls": 2,
        "retries": 0,
        "totalMs": 7109,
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
  "configurationId": "B0",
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
        "reply": "Có. Ví nhỏ đỏ (fixture-product-024), variant one-size da tổng hợp, giá 17.00 USD/chiếc — trong trần 20 USD không quá. Còn hàng. Chưa gồm thuế/phí vận chuyển. Lấy 1 chiếc chứ?",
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
            "quantity": 1,
            "productIds": [],
            "limit": 10
          },
          "history": [
            {
              "role": "user",
              "content": "Tôi muốn ví nhỏ đỏ, trần một chiếc 20 USD."
            },
            {
              "role": "assistant",
              "content": "Có. Ví nhỏ đỏ (fixture-product-024), variant one-size da tổng hợp, giá 17.00 USD/chiếc — trong trần 20 USD không quá. Còn hàng. Chưa gồm thuế/phí vận chuyển. Lấy 1 chiếc chứ?"
            }
          ]
        },
        "traceId": "held-out-060-turn-1",
        "usage": {
          "inputTokens": 16369,
          "outputTokens": 418,
          "modelCalls": 3,
          "toolCalls": 2,
          "retries": 0,
          "totalMs": 5273,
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
          "durationMs": 2666,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1039,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "commerce_quote",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 1564,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        }
      ],
      "usage": {
        "inputTokens": 16369,
        "outputTokens": 418,
        "modelCalls": 3,
        "toolCalls": 2,
        "retries": 0,
        "totalMs": 5273,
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
          "durationMs": 3107,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 2,
          "tool": "catalog_search",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 2766,
          "model": "alitp-intl/deepseek-v4.1-flash",
          "promptVersion": "b0-v3",
          "configurationId": "B0"
        },
        {
          "stage": "validation",
          "status": "error",
          "durationMs": 0,
          "promptVersion": "b0-v3",
          "configurationId": "B0",
          "code": "invalid_output"
        }
      ],
      "usage": {
        "inputTokens": 10899,
        "outputTokens": 432,
        "modelCalls": 2,
        "toolCalls": 1,
        "retries": 0,
        "totalMs": 5876,
        "costUsd": null
      },
      "hardConstraints": null,
      "errorCode": "invalid_output",
      "semanticAudit": "pending",
      "diagnostics": [
        {
          "systemHead": "Bạn là một trợ lý mua sắm cho đồ án, cấu hình B0: một agent ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote",
            "knowledge_retrieve"
          ],
          "lastRole": "user",
          "last": "Bây giờ ví đỏ tối đa 10 USD thôi.",
          "outcome": {
            "finishReason": "tool_calls",
            "content": "",
            "toolCalls": [
              {
                "name": "catalog_search",
                "arguments": "{\"terms\":[\"ví\"],\"attributes\":{\"color\":[\"đỏ\"]},\"maxBudget\":{\"amount\":\"10\",\"currency\":\"USD\",\"operator\":\"lte\",\"scope\":\"unit\"},\"productIds\":[],\"limit\":10}"
              }
            ]
          }
        },
        {
          "systemHead": "Bạn là một trợ lý mua sắm cho đồ án, cấu hình B0: một agent ",
          "tools": [
            "catalog_search",
            "catalog_get",
            "commerce_quote",
            "knowledge_retrieve"
          ],
          "lastRole": "tool",
          "last": "[]",
          "outcome": {
            "finishReason": "stop",
            "content": "Không có kết quả: catalog không có ví đỏ giá không quá 10 USD (1 chiếc). Giữ số lượng 1. Muốn nới trần hay đổi màu?",
            "toolCalls": []
          }
        }
      ]
    }
  ]
}
```
