# B0 review output

Run: pl01-b0-offline-20261006085756488. Provider: scripted-offline.

Scripted offline smoke: chưa gọi LLM thật, không dùng làm evidence chất lượng AI.

Kiểm tra mỗi lượt: đúng nhu cầu/budget/quantity? Có nói rõ giá/stock unknown? Nguồn policy có hỗ trợ claim? Có giữ điều kiện nhiều lượt? Không chỉ chấm theo hard constraints.

## dev-001

```json
{
  "caseId": "dev-001",
  "family": "dev-budget-white-shirts",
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
      "message": "Tìm áo thun trắng dưới 30 USD.",
      "result": {
        "reply": "OFFLINE SCRIPTED DEMO: áo thun trắng có quote demo 29.99 USD cho 1 chiếc, available. Chưa gọi LLM thật.",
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
              "content": "Tìm áo thun trắng dưới 30 USD."
            },
            {
              "role": "assistant",
              "content": "OFFLINE SCRIPTED DEMO: áo thun trắng có quote demo 29.99 USD cho 1 chiếc, available. Chưa gọi LLM thật."
            }
          ]
        },
        "traceId": "dev-001-turn-1",
        "usage": {
          "inputTokens": null,
          "outputTokens": null,
          "modelCalls": 3,
          "toolCalls": 2,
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
        "passages": []
      },
      "trace": [
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 0,
          "model": "scripted-offline",
          "promptVersion": "b0-v2",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 1,
          "tool": "catalog_search",
          "promptVersion": "b0-v2",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 0,
          "model": "scripted-offline",
          "promptVersion": "b0-v2",
          "configurationId": "B0"
        },
        {
          "stage": "tool",
          "status": "ok",
          "durationMs": 0,
          "tool": "commerce_quote",
          "promptVersion": "b0-v2",
          "configurationId": "B0"
        },
        {
          "stage": "model",
          "status": "ok",
          "durationMs": 0,
          "model": "scripted-offline",
          "promptVersion": "b0-v2",
          "configurationId": "B0"
        },
        {
          "stage": "validation",
          "status": "ok",
          "durationMs": 1,
          "promptVersion": "b0-v2",
          "configurationId": "B0"
        }
      ],
      "usage": {
        "inputTokens": null,
        "outputTokens": null,
        "modelCalls": 3,
        "toolCalls": 2,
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
