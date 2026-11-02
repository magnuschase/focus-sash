import { Module } from '@nestjs/common';
import { AdminUsersController } from './admin-users.controller';
import { AdminUsersRepository } from './admin-users.repository';
import { AdminUsersService } from './admin-users.service';
import { ADMIN_USERS_REPOSITORY } from './admin.tokens';

@Module({
	controllers: [AdminUsersController],
	providers: [
		AdminUsersService,
		{ provide: ADMIN_USERS_REPOSITORY, useClass: AdminUsersRepository },
	],
})
export class AdminModule {}
