@echo off
chcp 936 >nul
cd /d "%~dp0"
title 滚母工具箱 - 一键打包助手

:MENU
cls
echo ========================================================
echo               滚母工具箱 - 本地一键打包脚本
echo ========================================================
echo.
echo   [1] 日常轻量版  (~2.5 MB，依赖系统 .NET 10，输出至 ReleaseExe)
echo   [2] 机房独立版  (~55 MB，自带完整运行时，输出至 ReleasePortable)
echo   [3] 全部打包    (同时生成轻量版 + 机房独立版)
echo   [0] 退出
echo.
set /p choice=请输入选项编号 [1/2/3/0] 后按回车: 

if "%choice%"=="1" goto BUILD_LITE
if "%choice%"=="2" goto BUILD_PORTABLE
if "%choice%"=="3" goto BUILD_ALL
if "%choice%"=="0" exit /b
goto MENU

:KILL_OLD
echo.
echo [步骤 1/3] 正在关闭运行中的 滚母工具箱.exe...
taskkill /f /im "滚母工具箱.exe" >nul 2>&1
goto :eof

:BUILD_LITE
call :KILL_OLD
echo [步骤 2/3] 正在清理旧的 ReleaseExe 目录...
if exist "ReleaseExe" rd /s /q "ReleaseExe"
echo [步骤 3/3] 正在编译日常轻量单文件版 (~2.5 MB)...
dotnet publish HardwareAPI.csproj -c Release -r win-x64 --self-contained false /p:PublishSingleFile=true /p:IncludeNativeLibrariesForSelfExtract=true /p:DebugType=none /p:DebugSymbols=false -o ./ReleaseExe
if %errorlevel% neq 0 goto ERROR
echo.
echo [完成] 轻量版已生成: %~dp0ReleaseExe\滚母工具箱.exe
explorer "ReleaseExe"
pause
goto MENU

:BUILD_PORTABLE
call :KILL_OLD
echo [步骤 2/3] 正在清理旧的 ReleasePortable 目录...
if exist "ReleasePortable" rd /s /q "ReleasePortable"
echo [步骤 3/3] 正在编译机房独立便携版 (内嵌 .NET 10 运行时)...
dotnet publish HardwareAPI.csproj -c Release -r win-x64 --self-contained true /p:PublishSingleFile=true /p:IncludeNativeLibrariesForSelfExtract=true /p:EnableCompressionInSingleFile=true /p:DebugType=none /p:DebugSymbols=false -o ./ReleasePortable
if %errorlevel% neq 0 goto ERROR
echo.
echo [完成] 机房独立版已生成: %~dp0ReleasePortable\滚母工具箱.exe
explorer "ReleasePortable"
pause
goto MENU

:BUILD_ALL
call :KILL_OLD
echo [步骤 2/4] 正在清理输出目录...
if exist "ReleaseExe" rd /s /q "ReleaseExe"
if exist "ReleasePortable" rd /s /q "ReleasePortable"
echo [步骤 3/4] 正在编译日常轻量版...
dotnet publish HardwareAPI.csproj -c Release -r win-x64 --self-contained false /p:PublishSingleFile=true /p:IncludeNativeLibrariesForSelfExtract=true /p:DebugType=none /p:DebugSymbols=false -o ./ReleaseExe
if %errorlevel% neq 0 goto ERROR
echo [步骤 4/4] 正在编译机房独立版...
dotnet publish HardwareAPI.csproj -c Release -r win-x64 --self-contained true /p:PublishSingleFile=true /p:IncludeNativeLibrariesForSelfExtract=true /p:EnableCompressionInSingleFile=true /p:DebugType=none /p:DebugSymbols=false -o ./ReleasePortable
if %errorlevel% neq 0 goto ERROR
echo.
echo [完成] 两个版本均已生成完毕！
echo   - 轻量版: %~dp0ReleaseExe\滚母工具箱.exe
echo   - 独立版: %~dp0ReleasePortable\滚母工具箱.exe
pause
goto MENU

:ERROR
echo.
echo [错误] 编译打包失败，请检查上方红字报错信息！
pause
goto MENU
