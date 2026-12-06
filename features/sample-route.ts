// Example: your own DB table and your own REST endpoint.
import {IExtensionObject} from '../node_modules/pigallery2-extension-kit';
import {UserRoles} from '../node_modules/pigallery2-extension-kit/lib/common/entities/UserDTO';
// Packages of the main app (listed in the package.json of pigallery2) need no ./node_modules prefix
import {Column, Entity, Index, PrimaryGeneratedColumn} from 'typeorm';
import {TestConfig} from '../config';

// Using typeorm for ORM
@Entity()
class TestLoggerEntity {
  @Index()
  @PrimaryGeneratedColumn({unsigned: true})
  id!: number;

  @Column()
  text!: string;
}

export const addSampleRoute = async (extension: IExtensionObject<TestConfig>): Promise<void> => {
  // Adding a custom SQL table. It survives reindexing, but a DB rebuild (e.g. after an upgrade) drops it, like every table but the users.
  await extension.db.setExtensionTables([TestLoggerEntity]);

  // A REST endpoint for logged-in users: <apiPath>/extension/<extensionId>/sample
  extension.RESTApi.get.jsonResponse(['/sample'], UserRoles.User, async () => {
    // Inserting into our extension table and returning with the result
    const conn = await extension.db.getSQLConnection();
    await conn.getRepository(TestLoggerEntity).save({text: 'called /sample at: ' + Date.now()});
    return await conn.getRepository(TestLoggerEntity).find();
  });
};
