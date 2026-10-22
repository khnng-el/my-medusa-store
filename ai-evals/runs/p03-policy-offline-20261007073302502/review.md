# P03 policy/combined offline smoke

Scripted provider, application/tool/fixture thật. Không phải live LLM hoặc benchmark chất lượng.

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
          "inputTokens": null,
          "outputTokens": null,
          "modelCalls": 3,
          "toolCalls": 1,
          "retries": 0,
          "totalMs": 8,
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
          "durationMs": 0,
          "model": "scripted-offline",
          "agent": "coordinator",
          "promptVersion": "coordinator-v2",
          "configurationId": "B1"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v2",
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
          "taskId": "93df66f2-0a5f-4bc8-9007-f2ec47ab699c",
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
          "durationMs": 0,
          "model": "scripted-offline",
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
          "durationMs": 1,
          "model": "scripted-offline",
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
          "promptVersion": "coordinator-v2",
          "configurationId": "B1",
          "branch": "policy",
          "sender": "support",
          "traceId": "dev-005-turn-1",
          "taskId": "4788e343-56d1-4f8f-9f2c-b9b7368ead0b",
          "parentTaskId": "93df66f2-0a5f-4bc8-9007-f2ec47ab699c",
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
          "configurationId": "B1",
          "branch": "policy"
        }
      ],
      "usage": {
        "inputTokens": null,
        "outputTokens": null,
        "modelCalls": 3,
        "toolCalls": 1,
        "retries": 0,
        "totalMs": 9,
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

## smoke-p03-combined

```json
{
  "caseId": "smoke-p03-combined",
  "family": "smoke-p03-combined-demo",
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
      "message": "Tìm áo thun trắng dưới 30 USD và cho biết chính sách đổi trả demo.",
      "result": {
        "reply": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Áo thun trắng cotton (dữ liệu demo)\nThuộc tính từ nguồn: category: áo thun; color: trắng; material: cotton; size: M\nBáo giá: 29.99 USD (tổng cho 1 sản phẩm)\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối.\n\nThông tin từ nguồn chính sách demo:\nChính sách demo đổi trả: được yêu cầu đổi trả trong 14 ngày, sản phẩm chưa sử dụng và còn nhãn. Không áp dụng cho sản phẩm đã dùng.",
        "productIds": [
          "fixture-product-001"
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
              "áo thun"
            ],
            "attributes": {
              "color": [
                "trắng"
              ]
            },
            "maxBudget": {
              "amount": "30.00",
              "currency": "USD"
            },
            "productIds": [],
            "limit": 5
          },
          "history": [
            {
              "role": "user",
              "content": "Tìm áo thun trắng dưới 30 USD và cho biết chính sách đổi trả demo."
            },
            {
              "role": "assistant",
              "content": "Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:\n1. Áo thun trắng cotton (dữ liệu demo)\nThuộc tính từ nguồn: category: áo thun; color: trắng; material: cotton; size: M\nBáo giá: 29.99 USD (tổng cho 1 sản phẩm)\nTồn kho: đủ số lượng theo dữ liệu nguồn\n\nMỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối.\n\nThông tin từ nguồn chính sách demo:\nChính sách demo đổi trả: được yêu cầu đổi trả trong 14 ngày, sản phẩm chưa sử dụng và còn nhãn. Không áp dụng cho sản phẩm đã dùng."
            }
          ]
        },
        "traceId": "smoke-p03-combined-turn-1",
        "usage": {
          "inputTokens": null,
          "outputTokens": null,
          "modelCalls": 4,
          "toolCalls": 3,
          "retries": 0,
          "totalMs": 11,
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
          }
        ],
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
          "durationMs": 0,
          "model": "scripted-offline",
          "agent": "coordinator",
          "promptVersion": "coordinator-v2",
          "configurationId": "B1"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v2",
          "configurationId": "B1",
          "branch": "combined"
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "product",
          "promptVersion": "product-v2",
          "configurationId": "B1",
          "branch": "combined",
          "sender": "coordinator",
          "traceId": "smoke-p03-combined-turn-1",
          "taskId": "4f5fa81d-a11a-4fd9-9a6a-c413dee8f313",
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
          "durationMs": 0,
          "model": "scripted-offline",
          "agent": "product",
          "promptVersion": "product-v2",
          "configurationId": "B1"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 2,
          "tool": "catalog_search",
          "agent": "product",
          "promptVersion": "product-v2",
          "configurationId": "B1"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 0,
          "model": "scripted-offline",
          "agent": "product",
          "promptVersion": "product-v2",
          "configurationId": "B1"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "commerce_quote",
          "agent": "product",
          "promptVersion": "product-v2",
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
          "traceId": "smoke-p03-combined-turn-1",
          "taskId": "18c36bd7-89b4-44cf-a9eb-918ab2c905ae",
          "parentTaskId": "4f5fa81d-a11a-4fd9-9a6a-c413dee8f313",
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
          "traceId": "smoke-p03-combined-turn-1",
          "taskId": "7ddeb444-88da-4a94-ae54-db2815c3c144",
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
          "traceId": "smoke-p03-combined-turn-1",
          "taskId": "018a96d2-85af-4803-9f8c-bc6ca4d43166",
          "parentTaskId": "7ddeb444-88da-4a94-ae54-db2815c3c144",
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
          "durationMs": 0,
          "model": "scripted-offline",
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
          "durationMs": 0,
          "configurationId": "B1",
          "branch": "combined"
        }
      ],
      "usage": {
        "inputTokens": null,
        "outputTokens": null,
        "modelCalls": 4,
        "toolCalls": 3,
        "retries": 0,
        "totalMs": 11,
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

## smoke-p03-missing-source

```json
{
  "caseId": "smoke-p03-missing-source",
  "family": "smoke-p03-missing-source-demo",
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
      "message": "Có chính sách demo giao tàu vũ trụ không?",
      "result": {
        "reply": "Chưa có nguồn chính sách demo phù hợp để xác minh câu hỏi này. Bạn có thể nêu rõ nội dung cần hỏi hoặc cung cấp chính sách sau.",
        "productIds": [],
        "citations": [],
        "nextState": {
          "conditions": null,
          "history": [
            {
              "role": "user",
              "content": "Có chính sách demo giao tàu vũ trụ không?"
            },
            {
              "role": "assistant",
              "content": "Chưa có nguồn chính sách demo phù hợp để xác minh câu hỏi này. Bạn có thể nêu rõ nội dung cần hỏi hoặc cung cấp chính sách sau."
            }
          ]
        },
        "traceId": "smoke-p03-missing-source-turn-1",
        "usage": {
          "inputTokens": null,
          "outputTokens": null,
          "modelCalls": 2,
          "toolCalls": 1,
          "retries": 0,
          "totalMs": 8,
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
          "durationMs": 0,
          "model": "scripted-offline",
          "agent": "coordinator",
          "promptVersion": "coordinator-v2",
          "configurationId": "B1"
        },
        {
          "stage": "routing",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v2",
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
          "traceId": "smoke-p03-missing-source-turn-1",
          "taskId": "0a9531ed-f430-4875-9ad4-1dc9cafcea52",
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
          "durationMs": 0,
          "model": "scripted-offline",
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
          "stage": "validation",
          "status": "ok",
          "durationMs": 0,
          "agent": "support",
          "promptVersion": "support-v2",
          "configurationId": "B1",
          "supportStatus": "no-source",
          "claimCount": 0
        },
        {
          "stage": "handoff",
          "status": "ok",
          "durationMs": 0,
          "agent": "coordinator",
          "promptVersion": "coordinator-v2",
          "configurationId": "B1",
          "branch": "policy",
          "sender": "support",
          "traceId": "smoke-p03-missing-source-turn-1",
          "taskId": "d28f73c0-d507-4548-8034-952813f3adb5",
          "parentTaskId": "0a9531ed-f430-4875-9ad4-1dc9cafcea52",
          "handoffVersion": "ai-handoff-v1",
          "semanticVersion": "commerce-semantics-v2",
          "handoffStatus": "empty",
          "factCount": 0,
          "quoteCount": 0,
          "passageCount": 0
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
        "inputTokens": null,
        "outputTokens": null,
        "modelCalls": 2,
        "toolCalls": 1,
        "retries": 0,
        "totalMs": 8,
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
