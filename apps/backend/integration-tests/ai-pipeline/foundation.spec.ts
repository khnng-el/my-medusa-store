import { userInfo } from "node:os"
import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import {
  IInventoryService, IProductModuleService, IRegionModuleService, IStockLocationService,
} from "@medusajs/framework/types"
import AiConversationModuleService from "../../src/modules/ai-conversation/service"
import { AI_CONVERSATION_MODULE } from "../../src/modules/ai-conversation"

const { assertPipelineEnvironment } = require("../ai-pipeline-safety.cjs")
const dbName = assertPipelineEnvironment(process.env, userInfo().username)
jest.setTimeout(120000)

medusaIntegrationTestRunner({
  dbName, inApp: true,
  testSuite: ({ getContainer }) => {
    const regions = () => getContainer().resolve<IRegionModuleService>(Modules.REGION)

    it("boots Medusa on the exact allocated local test database", () => {
      const config = getContainer().resolve(ContainerRegistrationKeys.CONFIG_MODULE)
      expect(config.projectConfig.databaseUrl).toBe(process.env.DATABASE_URL)
      if (!config.projectConfig.databaseUrl) { throw new Error("AI_TEST_TARGET_INVALID") }
      expect(new URL(config.projectConfig.databaseUrl).pathname).toBe(`/${dbName}`)
      expect(process.env.MEDUSA_DB_SCHEMA).toBe("public")
    })

    it("migrates core and AI modules without seeding catalog or conversations", async () => {
      const container = getContainer()
      const products = container.resolve<IProductModuleService>(Modules.PRODUCT)
      const inventory = container.resolve<IInventoryService>(Modules.INVENTORY)
      const locations = container.resolve<IStockLocationService>(Modules.STOCK_LOCATION)
      const conversations = container.resolve<AiConversationModuleService>(AI_CONVERSATION_MODULE)
      const lists = await Promise.all([
        products.listProducts(), products.listProductVariants(), regions().listRegions(),
        inventory.listInventoryItems({}), locations.listStockLocations({}),
        conversations.listAiConversations(), conversations.listAiMessages(),
      ])
      for (const list of lists) { expect(list).toHaveLength(0) }
    })

    it("persists a test-only region through a module service and query.graph", async () => {
      const region = await regions().createRegions({
        name: "AI pipeline foundation test", currency_code: "vnd", countries: [],
      })
      expect(await regions().retrieveRegion(region.id)).toMatchObject({
        id: region.id, name: "AI pipeline foundation test", currency_code: "vnd",
      })
      const query = getContainer().resolve(ContainerRegistrationKeys.QUERY)
      const { data } = await query.graph({
        entity: "region", fields: ["id", "name", "currency_code"], filters: { id: region.id },
      })
      expect(data).toEqual([{
        id: region.id, name: "AI pipeline foundation test", currency_code: "vnd",
      }])
    })

    it("restores an empty region module before the next test", async () => {
      expect(await regions().listRegions()).toHaveLength(0)
    })
  },
})
