/** Values match Better Auth's admin plugin (`user.role`). */
export const USER_ROLE = {
	User: 'user',
	Admin: 'admin',
} as const;

export type UserRole = (typeof USER_ROLE)[keyof typeof USER_ROLE];
