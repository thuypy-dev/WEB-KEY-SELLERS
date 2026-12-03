

import { Body, Controller, HttpCode, HttpStatus, Post, Req, Res, UnauthorizedException, UseGuards } from '@nestjs/common';
import * as express from "express";
import { SignupDto } from '../dto/signup.dto';
import { AuthService } from './auth.service';
import { LoginDto } from '../dto/login.dto';
import { AuthGuard } from '@nestjs/passport';
import { Throttle } from '@nestjs/throttler';
import { JwtAuthGuard } from '../guards/jwt-auth.guard'; 
import { GetUser } from '../decorators/get_user.decorator';
import type { RequestWithUser } from '../interfaces/request_user.interface';
import { ChangePasswordDto } from '../dto/change-password.dto';
import { ForgotPasswordDto } from '../dto/forgot-password.dto';
import { ResetPasswordDto } from '../dto/reset-password.dto';
import { GoogleLoginDto } from '../dto/google-login.dto';


@Controller('auth')
export class AuthController {
    constructor(private readonly authService: AuthService) { }

    private getAccessCookieOptions() {
        return {
            httpOnly: true,
            sameSite: 'lax' as const,
            secure: process.env.NODE_ENV === 'production',
            maxAge: 15 * 60 * 1000, // 15 phút
            path: '/',
        };
    }

    private getRefreshCookieOptions() {
        return {
            httpOnly: true, // cấm JS đọc, tránh hacker trộm token bằng mã độc (XSS)
            sameSite: 'lax' as const, // hạn chế gửi chéo tránh web lạ gửi lệnh mạo danh
            secure: process.env.NODE_ENV === 'production', // chỉ gửi qua HTTPS ở production
            maxAge: 30 * 24 * 60 * 60 * 1000, // tự hủy token (30 ngày)
            path: '/',
        };
    }

    @Post('signup')
    @Throttle({ default: { limit: 5, ttl: 60000 } }) // Giới hạn 5 request mỗi 60 giây
    @HttpCode(HttpStatus.CREATED) // 201
    async signup(@Body() dto: SignupDto,
        @Res({ passthrough: true }) res: express.Response) {

        const data = await this.authService.signup(dto);

        res.cookie('accessToken', data.accessToken, this.getAccessCookieOptions());
        res.cookie('refreshToken', data.refreshToken, this.getRefreshCookieOptions());
        return {
            user: data['user'] // Trick để lấy user nếu có
        }
    }

    @Post('login')
    @Throttle({ default: { limit: 5, ttl: 60000 } }) // Giới hạn 5 request mỗi 60 giây
    @HttpCode(HttpStatus.OK) //200
    async login(
        @Body() dto: LoginDto,
        @Res({ passthrough: true }) res: express.Response
    ) {

        const { accessToken, refreshToken, user } = await this.authService.login(dto);
        res.cookie('accessToken', accessToken, this.getAccessCookieOptions());
        res.cookie('refreshToken', refreshToken, this.getRefreshCookieOptions());
        return {
            user
        }
    }

    @Post('google')
    @Throttle({ default: { limit: 10, ttl: 60000 } })
    @HttpCode(HttpStatus.OK)
    async googleLogin(
        @Body() dto: GoogleLoginDto,
        @Res({ passthrough: true }) res: express.Response
    ) {
        const { accessToken, refreshToken, user } = await this.authService.googleLogin(dto.credential, dto.accessToken);
        res.cookie('accessToken', accessToken, this.getAccessCookieOptions());
        res.cookie('refreshToken', refreshToken, this.getRefreshCookieOptions());
        return {
            user
        };
    }

    @Post('logout')
    @HttpCode(HttpStatus.OK) //200
    async logout(
        @Req() req: express.Request,
        @Res({ passthrough: true }) res: express.Response
    ) {
        const token = req.cookies?.refreshToken;
        if (token) {
            await this.authService.logout(token);
        }
        const clearOpts = {
            httpOnly: true,
            sameSite: 'lax' as const,
            secure: process.env.NODE_ENV === 'production',
            path: '/',
        };
        res.clearCookie('accessToken', clearOpts);
        res.clearCookie('refreshToken', clearOpts);

        return {
            message: 'Đăng xuất thành công'
        }
    }

    @Post('refresh')
    @HttpCode(HttpStatus.OK)
    @UseGuards(AuthGuard('jwt-refresh'))
    async refresh(@Req() req: RequestWithUser, @Res({ passthrough: true }) res: express.Response) {
        const userId = req.user?.userId;
        const role = req.user?.role;
        const oldJti = req.user?.jti;
        if (!oldJti) {
            throw new UnauthorizedException('Access Denied (Missing JTI)');
        }
        const { accessToken, refreshToken } = await this.authService.refreshToken(userId, role, oldJti);
        res.cookie('accessToken', accessToken, this.getAccessCookieOptions());
        res.cookie('refreshToken', refreshToken, this.getRefreshCookieOptions());
        return { ok: true };

    }

    @Post('change-password')
    @UseGuards(JwtAuthGuard) // Bắt buộc phải đăng nhập mới được đổi
    @HttpCode(HttpStatus.OK)
    async changePassword(
        @GetUser('userId') userId: string, 
        @Body() dto: ChangePasswordDto
    ) {
        return await this.authService.changePassword(userId, dto);
    }

    @Post('forgot-password')
    @Throttle({ default: { limit: 5, ttl: 60000 } }) // Chống spam gửi mail (5 lần / phút)
    @HttpCode(HttpStatus.OK)
    async forgotPassword(@Body() dto: ForgotPasswordDto) {
        return await this.authService.forgotPassword(dto);
    }

    @Post('reset-password')
    @Throttle({ default: { limit: 5, ttl: 60000 } }) // Chống brute-force dò OTP (5 lần / phút)
    @HttpCode(HttpStatus.OK)
    async resetPassword(@Body() dto: ResetPasswordDto) {
        return await this.authService.resetPassword(dto);
    }
}
