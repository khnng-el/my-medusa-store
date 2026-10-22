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
          "totalMs": 4,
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
          "durationMs": 1,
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
          "taskId": "9b7c42e8-971b-4b63-845f-bcb6184bd9d7",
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
          "stage": "model",
          "status": "ok",
          "durationMs": 0,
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
          "taskId": "37ba0774-4460-4839-b299-2ff22162991d",
          "parentTaskId": "9b7c42e8-971b-4b63-845f-bcb6184bd9d7",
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
        "totalMs": 4,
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
        "reply": "OFFLINE SCRIPTED DEMO: Áo thun trắng có quote demo 29.99 USD cho 1 chiếc, available. Chính sách demo: đổi trả trong 14 ngày khi chưa dùng và còn nhãn. Chưa gọi LLM thật.",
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
              "content": "OFFLINE SCRIPTED DEMO: Áo thun trắng có quote demo 29.99 USD cho 1 chiếc, available. Chính sách demo: đổi trả trong 14 ngày khi chưa dùng và còn nhãn. Chưa gọi LLM thật."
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
          "totalMs": 3,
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
          "taskId": "f7dbaef2-fefc-4521-8a64-d8d8bf2b937c",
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
          "durationMs": 1,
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
          "durationMs": 0,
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
          "promptVersion": "advisor-v3",
          "configurationId": "B1",
          "branch": "combined",
          "sender": "product",
          "traceId": "smoke-p03-combined-turn-1",
          "taskId": "7a28b832-6b62-46fb-8501-213c995359ef",
          "parentTaskId": "f7dbaef2-fefc-4521-8a64-d8d8bf2b937c",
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
          "taskId": "d1e79f45-307e-4c04-a046-fe1d7b77a923",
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
          "promptVersion": "advisor-v3",
          "configurationId": "B1",
          "branch": "combined",
          "sender": "support",
          "traceId": "smoke-p03-combined-turn-1",
          "taskId": "1b6a3375-8b68-4722-b59e-ce248a12a850",
          "parentTaskId": "d1e79f45-307e-4c04-a046-fe1d7b77a923",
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
          "promptVersion": "advisor-v3",
          "configurationId": "B1"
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
        "totalMs": 3,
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
          "totalMs": 1,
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
          "taskId": "ca5d7a47-ddc0-4fc1-b0bf-53ace444498a",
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
          "taskId": "bc927669-9024-4a29-8b72-2fca92daa208",
          "parentTaskId": "ca5d7a47-ddc0-4fc1-b0bf-53ace444498a",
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
        "totalMs": 1,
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
