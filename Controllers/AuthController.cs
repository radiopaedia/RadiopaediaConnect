using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;
using System.Threading.Tasks;
using RadiopaediaConnect.Services;

namespace RadiopaediaConnect.Controllers
{
    /// <summary>
    /// Anonymous by design: login must be reachable pre-auth, and me/quota check
    /// User.Identity themselves so the frontend gets a clean 401 to render the login page.
    /// </summary>
    [ApiController]
    [Route("api/auth")]
    [AllowAnonymous]
    public class AuthController : ControllerBase
    {
        private readonly RadiopaediaApiClient _apiClient;
        private readonly ILogger<AuthController> _logger;

        public AuthController(RadiopaediaApiClient apiClient, ILogger<AuthController> logger)
        {
            _apiClient = apiClient;
            _logger = logger;
        }

        [HttpGet("login")]
        public IActionResult Login(string returnUrl = "/")
        {
            return Challenge(new AuthenticationProperties { RedirectUri = returnUrl }, "Radiopaedia");
        }

        [HttpGet("me")]
        public IActionResult GetMe()
        {
            if (User.Identity?.IsAuthenticated != true)
            {
                return Unauthorized();
            }

            return Ok(new
            {
                username = User.FindFirst("urn:radiopaedia:username")?.Value,
                isAuthenticated = true
            });
        }

        [HttpGet("quota")]
        public async Task<IActionResult> GetQuota()
        {
            if (User.Identity?.IsAuthenticated != true)
            {
                return Unauthorized();
            }

            var username = User.FindFirst("urn:radiopaedia:username")?.Value;
            if (string.IsNullOrEmpty(username))
            {
                return Unauthorized("User session invalid.");
            }

            try
            {
                var quota = await _apiClient.GetUserQuotaAsync(username);

                // Nulls are not zeros here: a null limit is an unlimited account, and a quota we
                // could not read is unknown. Reporting either as 0 once showed "0/0" to a user
                // with no limit at all, so the UI is given the nulls and decides what to say.
                return Ok(new
                {
                    current = quota?.Current,
                    maximum = quota?.Maximum,
                    atCapacity = quota?.Current is int used && quota?.Maximum is int cap && used >= cap
                });
            }
            catch (Exception ex)
            {
                // A quota we cannot read must not block submission, so report it as unknown.
                _logger.LogWarning(ex, "[API] Could not read the draft quota for {Username}", username);
                return Ok(new { current = (int?)null, maximum = (int?)null, atCapacity = false });
            }
        }

        [HttpPost("logout")]
        public async Task<IActionResult> Logout()
        {
            await HttpContext.SignOutAsync();
            return Ok(new { message = "Logged out successfully" });
        }
    }
}