import { Body, Controller, Get, HttpCode, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiCookieAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { USER_ROLE } from '@focus-sash/contracts';
import type { ISessionUser } from '../../auth/SessionUser.interface';
import { ApiConflict } from '../../common/decorators/ApiConflict.decorator';
import { CurrentUser } from '../../common/decorators/CurrentUser.decorator';
import { Roles } from '../../common/decorators/Roles.decorator';
import {
	AdminUserDto,
	AdminUserPageDto,
	AdminUsersQueryDto,
	UpdateUserRoleDto,
	UserIdParamDto,
} from './admin.dto';
import { AdminUsersService } from './admin-users.service';

@ApiTags('admin')
@ApiCookieAuth()
@Roles(USER_ROLE.Admin)
@Controller('admin/users')
export class AdminUsersController {
	constructor(private readonly adminUsersService: AdminUsersService) {}

	@Get()
	@ApiOkResponse({ type: AdminUserPageDto })
	list(@Query() query: AdminUsersQueryDto) {
		return this.adminUsersService.listUsers(query);
	}

	@Patch(':id/role')
	@ApiConflict('USER_DEACTIVATED', 'CANNOT_DEMOTE_SELF', 'LAST_ADMIN')
	@ApiOkResponse({ type: AdminUserDto })
	changeRole(
		@CurrentUser() actor: ISessionUser,
		@Param() { id }: UserIdParamDto,
		@Body() { role }: UpdateUserRoleDto
	) {
		return this.adminUsersService.changeRole(actor.id, id, role);
	}

	/** Signs the user out and refuses their sign-ins until they are reactivated; their data stays. */
	@Post(':id/deactivate')
	@ApiConflict('CANNOT_DEACTIVATE_ADMIN')
	@HttpCode(200)
	@ApiOkResponse({ type: AdminUserDto })
	deactivate(@Param() { id }: UserIdParamDto) {
		return this.adminUsersService.deactivate(id);
	}

	@Post(':id/reactivate')
	@HttpCode(200)
	@ApiOkResponse({ type: AdminUserDto })
	reactivate(@Param() { id }: UserIdParamDto) {
		return this.adminUsersService.reactivate(id);
	}
}
