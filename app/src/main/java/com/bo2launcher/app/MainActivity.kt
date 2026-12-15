package com.bo2launcher.app

import android.Manifest
import android.app.AppOpsManager
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import android.os.Process
import android.provider.Settings
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.content.ContextCompat
import kotlinx.coroutines.delay

class MainActivity : ComponentActivity() {

    private lateinit var prefs: LauncherPrefs
    private var skipAutoLaunchFromIntent by mutableStateOf(false)

    private val notificationPermLauncher = registerForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) { /* Continuar aunque el usuario rechace notificaciones */ }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        prefs = LauncherPrefs(applicationContext)
        skipAutoLaunchFromIntent = intent?.getBooleanExtra(
            PresenceForegroundService.EXTRA_SKIP_AUTO_LAUNCH,
            false
        ) == true

        val initialSettings = prefs.load()
        DiscordSdkManager.initialize(applicationContext, initialSettings.discordAppId, prefs)
        DiscordSdkManager.handleOAuthCallback(intent, prefs)

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            if (ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS)
                != PackageManager.PERMISSION_GRANTED
            ) {
                notificationPermLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
            }
        }

        setContent {
            BO2LauncherScreen(
                prefs = prefs,
                skipInitialAutoLaunch = skipAutoLaunchFromIntent,
                onLaunchGame = { settings -> launchBlackOps2AndPresence(settings) }
            )
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        DiscordSdkManager.handleOAuthCallback(intent, prefs)
        if (intent.getBooleanExtra(PresenceForegroundService.EXTRA_SKIP_AUTO_LAUNCH, false)) {
            skipAutoLaunchFromIntent = true
        }
    }

    private fun launchBlackOps2AndPresence(settings: LauncherSettings) {
        prefs.save(settings)

        val launchIntent = packageManager.getLaunchIntentForPackage(settings.bo2PackageName)
        if (launchIntent == null) {
            Toast.makeText(
                this,
                "No se encontró T6 Requiem (${settings.bo2PackageName})",
                Toast.LENGTH_LONG
            ).show()
            return
        }

        val serviceIntent = Intent(this, PresenceForegroundService::class.java).apply {
            action = PresenceForegroundService.ACTION_START_PRESENCE
        }
        ContextCompat.startForegroundService(this, serviceIntent)

        launchIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        startActivity(launchIntent)
    }
}

@Composable
fun BO2LauncherScreen(
    prefs: LauncherPrefs,
    skipInitialAutoLaunch: Boolean,
    onLaunchGame: (LauncherSettings) -> Unit
) {
    val context = LocalContext.current
    var settings by remember { mutableStateOf(prefs.load()) }
    val discordSession by DiscordSdkManager.session.collectAsState()
    val gameRunning by PresenceForegroundService.gameRunning.collectAsState()
    var usageAccessGranted by remember { mutableStateOf(hasUsageStatsPermission(context)) }
    var bo2Installed by remember { mutableStateOf(isPackageInstalled(context, settings.bo2PackageName)) }

    var autoLaunchCancelled by remember { mutableStateOf(skipInitialAutoLaunch) }
    var countdownMs by remember { mutableStateOf(settings.autoLaunchDelayMs) }

    LaunchedEffect(Unit) {
        while (true) {
            usageAccessGranted = hasUsageStatsPermission(context)
            bo2Installed = isPackageInstalled(context, settings.bo2PackageName)
            delay(1500)
        }
    }

    LaunchedEffect(
        settings.autoLaunchEnabled,
        autoLaunchCancelled,
        discordSession.connected,
        usageAccessGranted,
        bo2Installed
    ) {
        if (
            settings.autoLaunchEnabled &&
            !autoLaunchCancelled &&
            discordSession.connected &&
            usageAccessGranted &&
            bo2Installed
        ) {
            var remaining = settings.autoLaunchDelayMs
            countdownMs = remaining
            while (remaining > 0 && !autoLaunchCancelled) {
                delay(100)
                remaining -= 100
                countdownMs = remaining.coerceAtLeast(0L)
            }
            if (!autoLaunchCancelled) {
                onLaunchGame(settings)
            }
        }
    }

    val bgColor = Color(0xFF121318)
    val cardColor = Color(0xFF1B1E26)
    val discordBlue = Color(0xFF5865F2)
    val launchGreen = Color(0xFF2ECC71)

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(bgColor)
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 24.dp, vertical = 32.dp)
    ) {
        Text(
            text = "BO2 Requiem Launcher",
            color = Color.White,
            fontSize = 30.sp,
            fontWeight = FontWeight.Bold
        )
        Spacer(modifier = Modifier.height(4.dp))
        Text(
            text = "Discord Rich Presence para T6 Requiem (Black Ops 2)",
            color = Color(0xFF9CA3AF),
            fontSize = 15.sp
        )

        Spacer(modifier = Modifier.height(24.dp))

        OutlinedTextField(
            value = settings.discordAppId,
            onValueChange = {
                autoLaunchCancelled = true
                settings = settings.copy(discordAppId = it)
                prefs.save(settings)
            },
            label = { Text("Discord Application ID") },
            singleLine = true,
            modifier = Modifier.fillMaxWidth()
        )

        Spacer(modifier = Modifier.height(14.dp))

        OutlinedTextField(
            value = settings.bo2PackageName,
            onValueChange = {
                autoLaunchCancelled = true
                settings = settings.copy(bo2PackageName = it)
                prefs.save(settings)
                bo2Installed = isPackageInstalled(context, it)
            },
            label = { Text("Package Name de T6 Requiem") },
            singleLine = true,
            modifier = Modifier.fillMaxWidth()
        )

        Spacer(modifier = Modifier.height(14.dp))

        OutlinedTextField(
            value = settings.manualState,
            onValueChange = {
                autoLaunchCancelled = true
                settings = settings.copy(manualState = it)
                prefs.save(settings)
            },
            label = { Text("Estado manual (ej. Origins Ronda 30)") },
            singleLine = true,
            modifier = Modifier.fillMaxWidth()
        )

        Spacer(modifier = Modifier.height(16.dp))

        Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Text(
                text = "Auto-ejecutar T6 Requiem al abrir",
                color = Color(0xFFE5E7EB),
                fontSize = 14.sp
            )
            Switch(
                checked = settings.autoLaunchEnabled,
                onCheckedChange = { enabled ->
                    autoLaunchCancelled = true
                    settings = settings.copy(autoLaunchEnabled = enabled)
                    prefs.save(settings)
                }
            )
        }

        Spacer(modifier = Modifier.height(16.dp))

        Button(
            onClick = {
                autoLaunchCancelled = true
                DiscordSdkManager.beginOAuthLogin(context, settings.discordAppId)
            },
            colors = ButtonDefaults.buttonColors(containerColor = discordBlue),
            shape = RoundedCornerShape(24.dp),
            modifier = Modifier
                .fillMaxWidth()
                .height(50.dp)
        ) {
            Text(
                text = if (discordSession.connected) "Reconectar Discord" else "Iniciar sesión con Discord",
                fontWeight = FontWeight.SemiBold,
                color = Color.White
            )
        }

        Spacer(modifier = Modifier.height(12.dp))

        if (!usageAccessGranted) {
            OutlinedButton(
                onClick = {
                    autoLaunchCancelled = true
                    context.startActivity(Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS))
                },
                shape = RoundedCornerShape(24.dp),
                modifier = Modifier
                    .fillMaxWidth()
                    .height(48.dp)
            ) {
                Text("Conceder Acceso al Uso", color = Color.White)
            }
            Spacer(modifier = Modifier.height(12.dp))
        }

        val isAutoCounting = settings.autoLaunchEnabled &&
            !autoLaunchCancelled &&
            discordSession.connected &&
            usageAccessGranted &&
            bo2Installed

        Button(
            onClick = {
                if (isAutoCounting) {
                    autoLaunchCancelled = true
                } else {
                    onLaunchGame(settings)
                }
            },
            colors = ButtonDefaults.buttonColors(
                containerColor = if (isAutoCounting) Color(0xFFF59E0B) else launchGreen
            ),
            shape = RoundedCornerShape(24.dp),
            modifier = Modifier
                .fillMaxWidth()
                .height(50.dp)
        ) {
            val btnLabel = if (isAutoCounting) {
                val secs = String.format("%.1f", countdownMs / 1000.0)
                "Abriendo T6 Requiem en $secs s (Cancelar)"
            } else {
                "Jugar"
            }
            Text(
                text = btnLabel,
                fontWeight = FontWeight.Bold,
                color = Color(0xFF0A140F)
            )
        }

        Spacer(modifier = Modifier.height(22.dp))

        Card(
            colors = CardDefaults.cardColors(containerColor = cardColor),
            shape = RoundedCornerShape(12.dp),
            modifier = Modifier.fillMaxWidth()
        ) {
            Column(modifier = Modifier.padding(18.dp)) {
                val discordLabel = if (discordSession.connected) {
                    "Discord: Conectado como ${discordSession.username ?: "Usuario"} (SDK listo)"
                } else {
                    "Discord: Desconectado (${if (discordSession.sdkReady) "SDK listo" else "Inicializando"})"
                }
                Text(text = discordLabel, color = Color.White, fontSize = 14.sp)
                Spacer(modifier = Modifier.height(4.dp))
                Text(
                    text = "Juego: ${if (gameRunning) "En ejecución" else if (bo2Installed) "Inactivo" else "No instalado"}",
                    color = Color(0xFFD1D5DB),
                    fontSize = 14.sp
                )
                Spacer(modifier = Modifier.height(4.dp))
                Text(
                    text = "Acceso al uso: ${if (usageAccessGranted) "Concedido" else "Pendiente"}",
                    color = Color(0xFFD1D5DB),
                    fontSize = 14.sp
                )
                Spacer(modifier = Modifier.height(4.dp))
                Text(
                    text = discordSession.statusText,
                    color = Color(0xFFD1D5DB),
                    fontSize = 14.sp
                )
            }
        }
    }
}

fun hasUsageStatsPermission(context: Context): Boolean {
    val appOps = context.getSystemService(Context.APP_OPS_SERVICE) as AppOpsManager
    val mode = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
        appOps.unsafeCheckOpNoThrow(
            AppOpsManager.OPSTR_GET_USAGE_STATS,
            Process.myUid(),
            context.packageName
        )
    } else {
        @Suppress("DEPRECATION")
        appOps.checkOpNoThrow(
            AppOpsManager.OPSTR_GET_USAGE_STATS,
            Process.myUid(),
            context.packageName
        )
    }
    return mode == AppOpsManager.MODE_ALLOWED
}

fun isPackageInstalled(context: Context, packageName: String): Boolean {
    if (packageName.isBlank()) return false
    return try {
        context.packageManager.getPackageInfo(packageName.trim(), 0)
        true
    } catch (_: Exception) {
        false
    }
}
