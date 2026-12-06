"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.addSampleRoute = void 0;
const tslib_1 = require("tslib");
const UserDTO_1 = require("../node_modules/pigallery2-extension-kit/lib/common/entities/UserDTO");
// Packages of the main app (listed in the package.json of pigallery2) need no ./node_modules prefix
const typeorm_1 = require("typeorm");
// Using typeorm for ORM
let TestLoggerEntity = class TestLoggerEntity {
};
tslib_1.__decorate([
    (0, typeorm_1.Index)(),
    (0, typeorm_1.PrimaryGeneratedColumn)({ unsigned: true }),
    tslib_1.__metadata("design:type", Number)
], TestLoggerEntity.prototype, "id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], TestLoggerEntity.prototype, "text", void 0);
TestLoggerEntity = tslib_1.__decorate([
    (0, typeorm_1.Entity)()
], TestLoggerEntity);
const addSampleRoute = async (extension) => {
    // Adding a custom SQL table. It survives reindexing, but a DB rebuild (e.g. after an upgrade) drops it, like every table but the users.
    await extension.db.setExtensionTables([TestLoggerEntity]);
    // A REST endpoint for logged-in users: <apiPath>/extension/<extensionId>/sample
    extension.RESTApi.get.jsonResponse(['/sample'], UserDTO_1.UserRoles.User, async () => {
        // Inserting into our extension table and returning with the result
        const conn = await extension.db.getSQLConnection();
        await conn.getRepository(TestLoggerEntity).save({ text: 'called /sample at: ' + Date.now() });
        return await conn.getRepository(TestLoggerEntity).find();
    });
};
exports.addSampleRoute = addSampleRoute;
//# sourceMappingURL=sample-route.js.map